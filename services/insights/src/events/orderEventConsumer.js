const amqp = require('amqplib');
const { isDatabaseDown } = require('../lib/database');
const { saveOrderPlaced, BadEventError } = require('./saveOrderPlaced');

const QUEUE = process.env.ORDER_EVENTS_QUEUE || 'order.placed';
const DEAD_LETTERS = process.env.ORDER_EVENTS_DLQ || `${QUEUE}.dlq`;
const RETRY_MS = 5000;

const log = (text) => console.log(`[order-events] ${text}`);
const wait = (ms) =>
  new Promise((resolve) => {
    setTimeout(resolve, ms);
  });

/**
 * Decides what happens to one message:
 *   saved           -> ack: RabbitMQ may forget it
 *   database down   -> wait, then put it back in the queue: the message is fine, we are not
 *   anything else   -> dead-letter queue: trying again would fail the same way
 */
async function handleMessage(channel, message, retryMs = RETRY_MS) {
  if (!message) return;
  try {
    let event;
    try {
      event = JSON.parse(message.content.toString('utf8'));
    } catch {
      throw new BadEventError('not valid JSON');
    }
    await saveOrderPlaced(event);
    channel.ack(message);
  } catch (err) {
    if (isDatabaseDown(err)) {
      log(`database unavailable, keeping the message (${err.message})`);
      await wait(retryMs);
      channel.nack(message, false, true);
      return;
    }
    console.error(`[order-events] message moved to ${DEAD_LETTERS}: ${err.message}`);
    channel.nack(message, false, false);
  }
}

/** Listens for new orders, and keeps trying to reconnect while RabbitMQ is away. */
async function startConsumer(url) {
  if (!url) {
    log('RABBIT_URL is not set, so new orders will not reach the charts');
    return;
  }
  const retry = () => setTimeout(() => startConsumer(url), RETRY_MS);
  let connection;
  try {
    connection = await amqp.connect(url);
    connection.on('error', (err) => log(`connection error: ${err.message}`));
    const channel = await connection.createChannel();
    channel.on('error', (err) => log(`channel error: ${err.message}`));
    await channel.assertQueue(DEAD_LETTERS, { durable: true });
    await channel.assertQueue(QUEUE, {
      durable: true,
      deadLetterExchange: '',
      deadLetterRoutingKey: DEAD_LETTERS,
    });
    await channel.prefetch(16);
    await channel.consume(QUEUE, (message) => {
      // The channel may have closed meanwhile. RabbitMQ then delivers the message again.
      handleMessage(channel, message).catch((err) => log(`could not answer RabbitMQ: ${err.message}`));
    });
    connection.on('close', () => {
      log('connection closed, trying again');
      retry();
    });
    log(`waiting for messages in "${QUEUE}"`);
  } catch (err) {
    log(`RabbitMQ is not reachable (${err.message}), trying again`);
    connection?.close().catch(() => {});
    retry();
  }
}

module.exports = { startConsumer, handleMessage };

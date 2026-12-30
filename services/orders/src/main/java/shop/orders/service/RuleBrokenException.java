package shop.orders.service;

/** The request is understood but not allowed. The message is shown to the customer. */
public class RuleBrokenException extends RuntimeException {
    public RuleBrokenException(String message) {
        super(message);
    }
}

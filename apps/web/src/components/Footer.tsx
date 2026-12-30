import { Link } from 'react-router'
import { shelfPath } from '../lib/shelves'
import { SHELF_ORDER, SHOP } from '../shop'

export function Footer() {
  return (
    <footer className="footer">
      <nav className="footer__shelves" aria-label="Shelves">
        {SHELF_ORDER.map((name) => (
          <Link key={name} to={shelfPath(name)}>
            {name}
          </Link>
        ))}
      </nav>
      <div className="footer__about">
        <p>
          {SHOP.name} is a student project for {SHOP.course}. Prices are examples, payment is pretend and
          nothing gets delivered.
        </p>
        <p>
          Made by {SHOP.team.slice(0, -1).join(', ')} and {SHOP.team.at(-1)}.
        </p>
      </div>
    </footer>
  )
}

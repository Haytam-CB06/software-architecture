# Local demo catalog provenance

The 120 product names are identifiable commercial products. Descriptions identify
specific variants or basic features. Prices and stock levels are **fictional demo
values**, not offers or live availability.

The image URLs in `scripts/seed_real_catalog.py` are **representative category
photos**, not manufacturer images of the exact named products. They use images
from Unsplash under the [Unsplash License](https://unsplash.com/license), which
permits free commercial and non-commercial use. The same photo is used for items
in a category. The seed should only be used in local development; exact product
photography, image attribution/provenance, and merchandising approval are needed
before presenting these records as a live store catalog. The UI falls back to
the original generated local imagery if a remote image fails to load.

Examples of primary manufacturer sources used to check model naming and key
specifications:

- [Apple MacBook Air M4 technical specifications](https://support.apple.com/en-ie/122209)
- [Sony WH-1000XM5 specifications](https://www.sony.com/electronics/support/wireless-headphones-bluetooth-headphones/wh-1000xm5/specifications)

The order service currently keeps promotions in memory and seeds four defaults
(`WELCOME10`, `SAVE20`, `VIP30`, `BOOKS15`) when it starts. There is no
persistent promotions table to seed without changing backend logic.

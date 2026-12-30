#!/usr/bin/env python3
"""Add an identifiable, rerunnable demo catalog through the existing product API.

Usage: python scripts/seed_real_catalog.py [--base-url http://localhost:5001]
The prices and inventory below are local demo values, not live offers. Photos are
representative category imagery from Unsplash, not manufacturer product shots.
"""

from __future__ import annotations

import argparse
from collections import Counter
from typing import Any

import requests


# Name | concise, checkable variant/specification and useful description | sample USD price
# Deliberately avoid unverified performance, compatibility, and health claims.
CATALOG: dict[str, str] = {
    "Computers": """
Apple MacBook Air 13-inch (M4, 2025)|13.6-inch Liquid Retina laptop with Apple M4 and 16GB unified memory; a portable work and study computer|999
Apple MacBook Air 15-inch (M4, 2025)|15.3-inch Liquid Retina laptop with Apple M4; extra screen space for daily work|1199
Apple MacBook Pro 14-inch (M4, 2024)|14-inch MacBook Pro with Apple M4; a compact professional notebook|1599
Microsoft Surface Laptop 7 13.8-inch|13.8-inch touchscreen Windows laptop; designed for mobile productivity|999
Microsoft Surface Pro 11|13-inch 2-in-1 Windows tablet; use with an optional keyboard|999
Dell XPS 13 (9340)|13.4-inch XPS notebook; slim Windows laptop for everyday computing|1199
Lenovo ThinkPad X1 Carbon Gen 12|14-inch business notebook in the ThinkPad X1 Carbon range|1499
ASUS Zenbook 14 OLED (UX3405)|14-inch OLED Zenbook laptop; compact display-focused work machine|899
Acer Swift Go 14 (SFG14-73)|14-inch Swift Go laptop for portable everyday use|749
Framework Laptop 13 (AMD Ryzen 7040 Series)|13.5-inch modular notebook with AMD Ryzen 7040 Series processors|1099
""",
    "Audio": """
Sony WH-1000XM5|Over-ear wireless noise-cancelling headphones; up to 30 hours playback with noise cancelling on|349
Sony WH-1000XM4|Over-ear wireless noise-cancelling headphones with a foldable design|279
Bose QuietComfort Ultra Headphones|Wireless over-ear noise-cancelling headphones in Bose's QuietComfort range|429
Apple AirPods Pro (2nd generation, USB-C)|In-ear wireless earbuds with a USB-C charging case and active noise cancellation|249
Apple AirPods Max (USB-C)|Over-ear wireless headphones with USB-C charging|549
Sennheiser Momentum 4 Wireless|Over-ear Bluetooth headphones with active noise cancellation|299
JBL Flip 6|Portable Bluetooth speaker with an IP67 dust- and water-resistance rating|129
JBL Charge 5|Portable Bluetooth speaker with a built-in power bank|179
Sonos Era 100|Wi-Fi home speaker with Bluetooth and voice-control support|249
Marshall Emberton II|Portable Bluetooth speaker in Marshall's Emberton range|169
""",
    "Phones & Tablets": """
Apple iPhone 16 128GB|6.1-inch iPhone 16 with 128GB storage; everyday smartphone for photos and apps|799
Apple iPhone 16 Plus 128GB|6.7-inch iPhone 16 Plus with 128GB storage and a larger display|899
Apple iPhone 16 Pro 128GB|6.3-inch iPhone 16 Pro with 128GB storage|999
Samsung Galaxy S24 128GB|6.2-inch Galaxy S24 smartphone with 128GB storage|749
Samsung Galaxy S24 Ultra 256GB|6.8-inch Galaxy S24 Ultra smartphone with 256GB storage and S Pen|1199
Google Pixel 9 128GB|6.3-inch Pixel 9 smartphone with 128GB storage|799
Google Pixel 9 Pro 128GB|6.3-inch Pixel 9 Pro smartphone with 128GB storage|999
Apple iPad (A16) 128GB Wi-Fi|11-inch iPad with A16 chip, Wi-Fi, and 128GB storage|349
Apple iPad Air 11-inch (M3) 128GB Wi-Fi|11-inch iPad Air with Apple M3 and 128GB storage|599
Samsung Galaxy Tab S9 FE 128GB Wi-Fi|10.9-inch Android tablet with 128GB storage and included S Pen|449
""",
    "Cameras": """
Canon EOS R50 RF-S18-45 Kit|Mirrorless EOS R50 camera with RF-S18-45mm kit zoom; a small interchangeable-lens setup|799
Canon EOS R10 RF-S18-45 Kit|EOS R10 mirrorless camera paired with RF-S18-45mm kit zoom|999
Canon EOS R6 Mark II Body|Full-frame mirrorless EOS R6 Mark II camera body; lens sold separately|2299
Nikon Z fc 16-50 VR Kit|Retro-styled Nikon Z fc mirrorless camera with 16-50mm VR zoom|1099
Nikon Z50 II 16-50 VR Kit|Nikon Z50 II mirrorless camera with 16-50mm VR zoom|1049
Sony Alpha a6700 Body|APS-C interchangeable-lens mirrorless camera body; lens sold separately|1399
Sony Alpha a7 IV Body|Full-frame Alpha a7 IV mirrorless camera body; lens sold separately|2499
Fujifilm X-T5 Body|APS-C Fujifilm X-T5 mirrorless camera body; lens sold separately|1699
Fujifilm X100VI|Fixed-lens digital camera with a 23mm F2 lens|1599
GoPro HERO13 Black|Compact action camera in the HERO Black range|399
""",
    "Gaming": """
Nintendo Switch OLED Model|Handheld and TV console with a 7-inch OLED screen|349
Nintendo Switch Lite|Handheld-only Nintendo Switch with integrated controls|199
PlayStation 5 Slim Disc Edition|PlayStation 5 console with an Ultra HD Blu-ray disc drive|499
PlayStation 5 DualSense Wireless Controller|Wireless controller for PlayStation 5 with haptic feedback|74
Xbox Series X 1TB|Xbox Series X console with 1TB internal storage|499
Xbox Series S 512GB|All-digital Xbox Series S console with 512GB internal storage|299
Xbox Wireless Controller Carbon Black|Wireless Xbox controller with textured grip|59
Steam Deck OLED 512GB|Handheld PC gaming device with OLED display and 512GB storage|549
Meta Quest 3 512GB|Standalone mixed-reality headset with 512GB storage|499
Logitech G502 X Gaming Mouse|Wired gaming mouse in Logitech's G502 X range|79
""",
    "Home & Furniture": """
IKEA BILLY Bookcase 80x28x202 cm|Tall adjustable-shelf bookcase for books and display objects|89
IKEA KALLAX Shelf Unit 77x77 cm|Four-compartment square shelf for storage and display|69
IKEA LACK Side Table 55x55 cm|Compact square side table for a living room or bedroom|19
IKEA POÄNG Armchair|Curved-frame armchair for reading or relaxing|129
IKEA MALM Chest of 4 Drawers|Four-drawer bedroom storage chest|179
IKEA RÅSKOG Utility Cart|Rolling three-tier cart for flexible storage|39
IKEA KUNGSFORS Wall Grid|Wall-mounted kitchen grid for hanging utensils and accessories|29
IKEA SKÅDIS Pegboard 56x56 cm|Wall pegboard for organizing tools, craft supplies, or a desk|24
IKEA HEKTAR Work Lamp|Adjustable metal task light for a desk or workbench|49
IKEA LAGKAPTEN Tabletop 120x60 cm|120 by 60 cm tabletop for building a simple work desk|39
""",
    "Kitchen": """
KitchenAid Artisan Series 5 Quart Tilt-Head Stand Mixer|5-quart tilt-head stand mixer for mixing, kneading, and whisking|449
KitchenAid K400 Blender|Countertop blender with a 56-ounce jar|299
Ninja AF101 Air Fryer|4-quart basket air fryer for small-batch cooking|99
Ninja Foodi DualZone DZ201|Two-basket air fryer with an 8-quart total capacity|199
Instant Pot Duo 6 Quart|6-quart electric multicooker for pressure cooking and slow cooking|99
Breville Barista Express BES870|Espresso machine with an integrated conical-burr grinder|699
Breville Smart Oven Air Fryer Pro BOV900|Countertop oven with air-fry and convection functions|399
OXO Good Grips 8-Piece POP Container Set|Airtight modular food-storage containers in an eight-piece set|99
Lodge 10.25-Inch Cast Iron Skillet|Pre-seasoned 10.25-inch cast-iron frying pan|29
Le Creuset Signature Round Dutch Oven 5.5 Qt|5.5-quart enameled cast-iron round Dutch oven|419
""",
    "Sports & Fitness": """
Manduka PRO Yoga Mat 6mm|6mm yoga mat for studio and home practice|138
Manduka eKO Lite Yoga Mat 4mm|4mm natural-rubber yoga mat for portable practice|82
TRX All-in-One Suspension Training System|Adjustable suspension trainer for bodyweight exercises|199
Bowflex SelectTech 552 Adjustable Dumbbells|Pair of adjustable dumbbells with selectable weights|429
Garmin Forerunner 255|GPS running watch with training and activity features|299
Garmin Forerunner 265|GPS running watch with an AMOLED display|449
Fitbit Charge 6|Wrist fitness tracker with heart-rate and activity tracking|159
Therabody Theragun Mini (2nd Generation)|Compact percussion massage device for travel or home use|199
Hydro Flask 32 oz Wide Mouth Bottle|32-ounce insulated stainless-steel water bottle|44
YETI Rambler 26 oz Bottle|26-ounce insulated stainless-steel bottle with a chug cap|39
""",
    "Outdoor & Travel": """
Osprey Farpoint 40 Travel Pack|40-liter carry-on travel backpack with a stowaway harness|185
Osprey Fairview 40 Travel Pack|40-liter travel backpack with a women-specific fit|185
Patagonia Black Hole Duffel 40L|40-liter travel duffel made for short trips and gear storage|159
The North Face Borealis Backpack|Everyday backpack with laptop storage and external bungee system|99
REI Co-op Half Dome SL 2+ Tent|Two-person-plus backpacking tent with two doors|349
MSR Hubba Hubba 2 Tent|Two-person backpacking tent with a freestanding design|549
Coleman Sundome 4-Person Tent|Four-person dome tent for campground trips|99
Nalgene Wide Mouth 32 oz Bottle|32-ounce reusable wide-mouth water bottle|16
Stanley Classic Legendary Bottle 1.1 qt|Insulated 1.1-quart bottle for hot or cold drinks|39
Victorinox Swiss Army Classic SD|Small pocket tool with scissors, blade, and nail file|24
""",
    "Beauty & Care": """
CeraVe Hydrating Facial Cleanser 12 oz|12-ounce gentle facial cleanser for normal-to-dry skin|16
CeraVe Moisturizing Cream 16 oz|16-ounce face and body moisturizing cream|19
The Ordinary Niacinamide 10% + Zinc 1% 30ml|30ml water-based niacinamide and zinc face serum|6
The Ordinary Hyaluronic Acid 2% + B5 30ml|30ml hydrating face serum with hyaluronic acid and vitamin B5|9
La Roche-Posay Anthelios Melt-In Milk Sunscreen SPF 60|Broad-spectrum SPF 60 sunscreen lotion|35
Neutrogena Hydro Boost Water Gel 1.7 oz|1.7-ounce gel facial moisturizer with hyaluronic acid|24
Olaplex No. 3 Hair Perfector 100ml|100ml pre-shampoo hair treatment|30
Dyson Supersonic Hair Dryer|High-speed hair dryer with magnetic styling attachments|429
Philips Sonicare 4100 Toothbrush|Rechargeable electric toothbrush with pressure sensor|49
Oral-B Pro 1000 CrossAction Toothbrush|Rechargeable oscillating electric toothbrush|49
""",
    "Books": """
Clean Code by Robert C. Martin|Paperback software-development book about readable and maintainable code|39
The Pragmatic Programmer (20th Anniversary Edition) by Hunt and Thomas|Updated practical software-development book for working programmers|49
Designing Data-Intensive Applications by Martin Kleppmann|Book about storage, reliability, and distributed-data design|54
The Design of Everyday Things by Don Norman|Book about usability and human-centered product design|19
Atomic Habits by James Clear|Book about small habit changes and everyday routines|24
Deep Work by Cal Newport|Book about focused work in a distracted environment|19
Sapiens by Yuval Noah Harari|Popular-history book on humankind's development|22
Educated by Tara Westover|Memoir of education, family, and self-discovery|19
The Hobbit by J.R.R. Tolkien|Classic fantasy adventure featuring Bilbo Baggins|14
Project Hail Mary by Andy Weir|Science-fiction novel about a lone astronaut and a space mission|19
""",
    "Toys & Games": """
LEGO Classic Large Creative Brick Box 10698|790-piece LEGO Classic brick box with storage container|59
LEGO Creator 3-in-1 Majestic Tiger 31129|755-piece animal building set with three build options|49
LEGO Icons Bonsai Tree 10281|878-piece botanical building and display set|49
LEGO Technic Bugatti Bolide 42151|905-piece Technic model sports car building set|49
Ravensburger GraviTrax Starter Set|Marble-run construction starter set with modular track pieces|69
Hasbro Monopoly Classic|Property-trading board game for family game nights|24
Hasbro Clue Classic|Mystery board game with rooms, suspects, and deduction|24
Mattel UNO Card Game|Color and number matching card game|9
Asmodee Catan Base Game|Resource-trading strategy board game for three to four players|54
Days of Wonder Ticket to Ride|Railway-route strategy board game set across North America|54
""",
}

# Existing Unsplash photo IDs in this repository; imagery is intentionally
# representative. See docs/catalog-image-rights.md for license and limitations.
IMAGE_IDS = {
    "Computers": "photo-1496181133206-80ce9b88a853",
    "Audio": "photo-1505740420928-5e560c06d30e",
    "Phones & Tablets": "photo-1511707171634-5f897ff02aa9",
    "Cameras": "photo-1516035069371-29a1b244cc32",
    "Gaming": "photo-1535223289827-42f1e9919769",
    "Home & Furniture": "photo-1494438639946-1ebd1d20bf85",
    "Kitchen": "photo-1556911220-bff31c812dba",
    "Sports & Fitness": "photo-1517836357463-d25dfeac3438",
    "Outdoor & Travel": "photo-1500534623283-312aade485b7",
    "Beauty & Care": "photo-1620916566398-39f1143ab7be",
    "Books": "photo-1512820790803-83ca734da794",
    "Toys & Games": "photo-1587654780291-39c9404d746b",
}


def products() -> list[dict[str, Any]]:
    result: list[dict[str, Any]] = []
    stock_cycle = [0, 3, 6, 11, 18, 24, 37, 52, 68, 91]
    for category, block in CATALOG.items():
        for row in block.strip().splitlines():
            name, description, price = [part.strip() for part in row.split("|")]
            result.append({
                "name": name,
                "description": description,
                "category": category,
                "price": float(price),
                "stock": stock_cycle[len(result) % len(stock_cycle)],
                "image_url": f"https://images.unsplash.com/{IMAGE_IDS[category]}?w=720&h=720&fit=crop",
            })
    return result


BROKEN_IMAGE_IDS = {
    "Kitchen": "photo-1556909114-f6e7ad7d4046",
    "Outdoor & Travel": "photo-1478131143081-5f1f41a6c2f6",
}


def get_existing(session: requests.Session, base_url: str) -> dict[str, dict[str, Any]]:
    existing: dict[str, dict[str, Any]] = {}
    skip = 0
    while True:
        response = session.get(f"{base_url}/api/products", params={"skip": skip, "limit": 100}, timeout=20)
        response.raise_for_status()  # Never create duplicates after a failed read.
        batch = response.json()
        if not isinstance(batch, list):
            raise ValueError("Product endpoint did not return an array")
        for item in batch:
            existing[item["name"].casefold()] = item
        if len(batch) < 100:
            return existing
        skip += 100


def seed(base_url: str) -> int:
    catalog = products()
    if len(catalog) < 120 or len(CATALOG) < 10:
        raise ValueError("Catalog must contain at least 120 products in 10 categories")
    if len({p["name"].casefold() for p in catalog}) != len(catalog):
        raise ValueError("Duplicate seed product name")
    counts = Counter(p["category"] for p in catalog)
    print(f"Catalog: {len(catalog)} identifiable items across {len(counts)} categories")

    with requests.Session() as session:
        existing = get_existing(session, base_url)
        created = skipped = reviews = images_repaired = 0
        for index, item in enumerate(catalog):
            key = item["name"].casefold()
            if key in existing:
                skipped += 1
                product_id = int(existing[key]["id"])
                old_id = BROKEN_IMAGE_IDS.get(item["category"])
                old_url = f"https://images.unsplash.com/{old_id}?w=720&h=720&fit=crop" if old_id else None
                if old_url and existing[key].get("image_url") == old_url:
                    response = session.put(
                        f"{base_url}/api/products/{product_id}",
                        json={"image_url": item["image_url"]}, timeout=20,
                    )
                    response.raise_for_status()
                    existing[key]["image_url"] = item["image_url"]
                    images_repaired += 1
            else:
                response = session.post(f"{base_url}/api/products", json=item, timeout=20)
                response.raise_for_status()
                product_id = int(response.json()["id"])
                existing[key] = {"id": product_id, **item}
                created += 1
            if index < 36:
                response = session.get(f"{base_url}/api/products/{product_id}/reviews", params={"limit": 50}, timeout=20)
                response.raise_for_status()
                if any(review.get("author_name") == "MultiShop demo shopper" for review in response.json()):
                    continue
                review = {
                    "author_name": "MultiShop demo shopper",
                    "rating": [5, 4, 5, 3][index % 4],
                    "comment": "Demo review for browsing and layout checks.",
                    "verified_purchase": False,
                }
                review_response = session.post(
                    f"{base_url}/api/products/{product_id}/reviews", json=review, timeout=20
                )
                review_response.raise_for_status()
                reviews += 1
        print(f"Created {created}, already present {skipped}, demo reviews {reviews}, repaired images {images_repaired}")
        if created:
            health = session.get(f"{base_url}/health", timeout=10)
            health.raise_for_status()
            if health.json().get("search") == "up":
                response = session.post(f"{base_url}/api/products/search/reindex", timeout=60)
                response.raise_for_status()
            else:
                print("Search index unavailable; SQL catalog search remains active")
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--base-url", default="http://localhost:5001")
    parser.add_argument("--check", action="store_true", help="Validate and count offline; do not write data")
    args = parser.parse_args()
    if args.check:
        items = products()
        assert len(items) == 120
        print(f"Valid: {len(items)} products across {len(CATALOG)} categories")
        return 0
    try:
        return seed(args.base_url.rstrip("/"))
    except (requests.RequestException, ValueError) as error:
        print(f"Seed failed safely: {error}")
        return 1


if __name__ == "__main__":
    raise SystemExit(main())

"""Demo products for a student moving into a room in Famagusta.

Prices (in Turkish lira) and stock are made-up demo values, not real offers.
Each line: photo name | product name | description | price | stock
"""

SHELVES = {
    "Sleep": """
bed-sheets|Cotton sheet set, single|Fitted sheet, top sheet and one pillowcase for a 90 × 190 cm dorm bed.|890|34
pillow|Pillow, medium|50 × 70 cm, hollow fibre. Machine washable at 40 °C.|420|60
duvet|Duvet, single|155 × 215 cm. Warm enough for January without heating on all night.|1350|22
blanket|Fleece blanket|130 × 170 cm. For the sofa, the bus or the beach in October.|480|41
mattress-protector|Mattress protector, single|Waterproof underside. Worth having on a mattress you did not choose.|560|28
bedside-lamp|Bedside lamp|E27 bulb included. UK three-pin plug.|540|19
alarm-clock|Alarm clock|Two bells, one AA battery, no snooze button.|290|25
room-fan|Standing fan|Three speeds, 40 cm. You will want it from May to October.|1690|17
heater|Electric heater|1500 W with thermostat. Most rooms here have no central heating.|1890|14
mosquito-net|Mosquito net|Hangs from one hook and covers a single bed.|380|30
""",
    "Study": """
desk-lamp|Desk lamp|Adjustable arm, warm and cool light. UK three-pin plug.|690|26
desk-chair|Desk chair|Height adjustable, on wheels. Comes in one box with an Allen key.|3450|9
desk|Small desk|100 × 50 cm. Fits under most dorm windows.|2950|7
plug-adapter|UK plug adapter|Sockets in Northern Cyprus are the British three-pin type. Bring your charger, add this.|120|140
extension-lead|Extension lead, 4 sockets|2 metres, UK plug, with a switch and overload protection.|390|52
notebook|Notebook, A4|160 squared pages, soft cover.|85|200
pens|Pens, box of 10|Blue, medium point.|95|160
calculator|Scientific calculator|For exams that do not allow phones. Check the model with your department.|780|33
headphones|Headphones|Over-ear, wired and wireless. For a shared room.|1490|24
backpack|Backpack, 25 litres|Padded sleeve for a 15-inch laptop and two bottle pockets.|1190|31
laptop-stand|Laptop stand|Folds flat. Raises the screen about 15 cm.|520|27
""",
    "Cook": """
kettle|Electric kettle, 1.7 litres|Switches itself off. UK three-pin plug.|850|29
frying-pan|Frying pan, 24 cm|Non-stick. Works on gas and electric rings.|620|35
saucepan|Saucepan with lid, 2 litres|Stainless steel. Pasta for two, soup for three.|740|23
cezve|Coffee pot (cezve)|Makes two small cups of Turkish coffee.|260|44
tea-glasses|Tea glasses, set of 6|The small curved ones, with saucers.|310|38
plates|Plates, set of 4|Two dinner plates and two bowls, stackable.|560|30
cutlery|Cutlery for 4|16 pieces, stainless steel.|430|36
knife|Kitchen knife|20 cm blade with a cover, so it can live in a drawer.|340|27
chopping-board|Chopping board|Bamboo, 35 × 25 cm.|230|46
food-boxes|Food boxes, set of 5|With lids. Freezer and microwave safe.|290|58
water-pump|Water bottle pump|Sits on a 19-litre bottle and charges by USB. Most students here buy drinking water.|450|49
mug|Mug|330 ml. Also holds pens.|140|90
""",
    "Wash": """
towels|Bath towels, set of 2|70 × 140 cm, cotton.|640|40
drying-rack|Drying rack|Folds flat. 18 metres of line, good on a balcony.|790|21
laundry-basket|Laundry basket|45 litres, with handles for the walk to the machines.|330|33
hangers|Hangers, pack of 20|Wood, with a trouser bar.|360|55
iron|Steam iron|2200 W. UK three-pin plug.|980|16
mop|Mop and bucket|With a wringer. Tiled floors need it weekly.|540|24
broom|Broom and dustpan|Long handle. Sand comes in from everywhere.|270|32
clothes-pegs|Clothes pegs, pack of 40|Wooden. It is windy by the sea.|75|120
soap|Hand soap, 3 bars|Olive oil soap.|130|85
""",
    "Get around": """
bicycle|City bicycle|7 gears, 28-inch wheels. The city is flat, so this is often faster than the bus.|7900|5
bike-lock|Bike lock|1.2 metre steel chain with two keys.|490|37
bike-helmet|Bike helmet|Adjustable, 54–61 cm.|690|18
umbrella|Umbrella|Folds to 30 cm. December and January are the wet months.|280|45
water-bottle|Water bottle, 750 ml|Steel, keeps water cold through a morning of lectures.|420|63
power-bank|Power bank, 10,000 mAh|About two phone charges. USB-C cable included.|890|42
tote-bag|Cotton tote bag|For the market and the library.|110|110
suitcase|Suitcase, 65 litres|Four wheels. Fits a 23 kg airline allowance.|2650|11
beach-towel|Beach towel|90 × 170 cm, dries quickly.|390|39
sunglasses|Sunglasses|UV400 lenses.|350|48
""",
}

# photo name: [(rating, comment), ...]
REVIEWS = {
    "plug-adapter": [
        (5, "Bought it before I landed. Phone charged on the first night."),
        (5, "Get two, one stays in the library bag."),
        (4, "Works. A little tight in older sockets."),
    ],
    "kettle": [(5, "Tea, noodles, coffee. Used every day."), (4, "Fast, but loud in a shared room.")],
    "water-pump": [(5, "No more lifting the big bottle."), (4, "One charge lasts me about a month.")],
    "duvet": [(5, "Warm. My room has no heater."), (3, "Good, but too warm by April.")],
    "heater": [(4, "Heats a small room in ten minutes. Watch the electricity bill.")],
    "room-fan": [(5, "Saved me in September."), (4, "Easy to put together.")],
    "desk-lamp": [(5, "The arm stays where I put it."), (4, "I use the warm light at night.")],
    "desk-chair": [(4, "Took me half an hour to build."), (5, "Much better than the dorm chair.")],
    "backpack": [(5, "Laptop, books and lunch all fit."), (4, "Side pockets are deep enough for a bottle.")],
    "bicycle": [(5, "Ten minutes to campus."), (4, "Good bike. Buy a proper lock with it.")],
    "drying-rack": [(4, "Fits on my balcony, dry in two hours.")],
    "frying-pan": [(4, "Eggs do not stick."), (5, "Right size for one person.")],
    "cezve": [(5, "My roommate from Izmir approves.")],
    "bed-sheets": [(4, "Soft after the first wash.")],
    "headphones": [(4, "I cannot hear my roommate anymore, which was the goal.")],
    "extension-lead": [(5, "My room has one socket. This fixed it.")],
}

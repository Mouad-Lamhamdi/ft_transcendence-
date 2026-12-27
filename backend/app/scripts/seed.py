"""Fill the database with demo agencies and vehicles.

Run it inside the API container:
    docker exec location-auto-api python -m app.scripts.seed

Repeat runs refresh demo data. Ownership collisions abort the transaction.
"""

from sqlalchemy import select

from app.core.database import SessionLocal
from app.models import Agency, User, Vehicle

# Seed owners can't log in: this is not a valid password hash.
NO_LOGIN = "!seed-account-no-login"

AGENCIES = [
    {"city": "Casablanca", "name": "Auto Cars Casablanca", "description": "Flagship showroom with branches at the Marina and on Anfa Boulevard."},
    {"city": "Rabat", "name": "Auto Cars Rabat", "description": "Agdal hub close to the train station and the university district."},
    {"city": "Marrakech", "name": "Auto Cars Marrakech", "description": "Gueliz lounge, ideal for Atlas mountain and desert road trips."},
    {"city": "Tangier", "name": "Auto Cars Tangier", "description": "City center branch, ten minutes from the port and the TGV station."},
    {"city": "Agadir", "name": "Auto Cars Agadir", "description": "Beachfront branch for coastal holidays and trips to the south."},
    {"city": "Fes", "name": "Auto Cars Fes", "description": "Ville Nouvelle branch near the airport road."},
]

# The first six cars are the ones the frontend shows (same slugs and data).
VEHICLES = [
    {
        "slug": "porsche-taycan-4s", "make": "Porsche", "model": "Taycan 4S", "category": "Electric Luxury",
        "year": 2025, "daily_price": 185, "fuel": "Electric", "transmission": "Automatic", "seats": 4,
        "horsepower": 536, "range_or_consumption": "464 km WLTP", "city": "Casablanca",
        "pickup_location": "Casablanca — Marina Showroom", "rating": 4.9, "review_count": 128, "is_available": True,
        "featured": True,
        "image_url": "https://images.unsplash.com/photo-1614200187524-dc4b892acf16?auto=format&fit=crop&w=1200&q=85",
        "description": "Dual-motor all-wheel-drive electric grand tourer combining track-calibrated precision with silent executive comfort. Ideal for coastal drives and flagship business arrivals.",
        "features": ["800V Ultra-Fast Charging", "Adaptive Air Suspension", "Panoramic Fixed Glass Roof", "BOSE Surround Sound", "Night Vision Assist", "Apple CarPlay & Android Auto"],
    },
    {
        "slug": "mercedes-c-class-amg", "make": "Mercedes-Benz", "model": "C-Class AMG Line", "category": "Executive Sedan",
        "year": 2024, "daily_price": 120, "fuel": "Hybrid", "transmission": "Automatic", "seats": 5,
        "horsepower": 255, "range_or_consumption": "5.8 L / 100 km", "city": "Casablanca",
        "pickup_location": "Casablanca — Anfa Boulevard", "rating": 4.8, "review_count": 94, "is_available": True,
        "featured": True,
        "image_url": "https://images.unsplash.com/photo-1618843479313-40f8afb4b4d8?auto=format&fit=crop&w=1200&q=85",
        "description": "Mild-hybrid executive saloon finished with AMG Line aero styling, sculpted ambient lighting, and MBUX voice navigation. Engineered for effortless highway cruising.",
        "features": ["AMG Styling Package", "MBUX 11.9\" Vertical Display", "Active Distance Assist", "64-Color Ambient Lighting", "Heated Leather Seats", "360° Parking Camera"],
    },
    {
        "slug": "volkswagen-golf-gti", "make": "Volkswagen", "model": "Golf GTI", "category": "Hot Hatch",
        "year": 2024, "daily_price": 78, "fuel": "Petrol", "transmission": "Manual", "seats": 5,
        "horsepower": 245, "range_or_consumption": "7.1 L / 100 km", "city": "Rabat",
        "pickup_location": "Rabat — Agdal Hub", "rating": 4.7, "review_count": 152, "is_available": True,
        "image_url": "https://images.unsplash.com/photo-1541899481282-d53bffe3c35d?auto=format&fit=crop&w=1200&q=85",
        "description": "Crisp 6-speed manual hot hatch blending everyday urban agility with unmistakable GTI cornering dynamics. A driver-focused favorite for spirited weekend escapes.",
        "features": ["6-Speed Manual Gearbox", "Limited-Slip Front Diff", "Digital Cockpit Pro", "Sport Bucket Seats", "LED Matrix Headlights", "Wireless Phone Charging"],
    },
    {
        "slug": "bmw-x5-xdrive40i", "make": "BMW", "model": "X5 xDrive40i", "category": "Luxury SUV",
        "year": 2025, "daily_price": 155, "fuel": "Hybrid", "transmission": "Automatic", "seats": 5,
        "horsepower": 375, "range_or_consumption": "8.4 L / 100 km", "city": "Marrakech",
        "pickup_location": "Marrakech — Gueliz Lounge", "rating": 4.9, "review_count": 111, "is_available": False,
        "image_url": "https://images.unsplash.com/photo-1555215695-3004980ad54e?auto=format&fit=crop&w=1200&q=85",
        "description": "Commanding all-terrain luxury SUV pairing a silky inline-six mild-hybrid powertrain with expansive cabin space and xDrive confidence across mountain and city routes.",
        "features": ["xDrive Intelligent AWD", "Curved Live Cockpit", "Harman Kardon Audio", "Four-Zone Climate Control", "Soft-Close Doors", "Hands-Free Tailgate"],
    },
    {
        "slug": "audi-a3-sportback", "make": "Audi", "model": "A3 Sportback", "category": "Compact",
        "year": 2024, "daily_price": 68, "fuel": "Diesel", "transmission": "Automatic", "seats": 5,
        "horsepower": 150, "range_or_consumption": "4.4 L / 100 km", "city": "Tangier",
        "pickup_location": "Tangier — City Center", "rating": 4.6, "review_count": 83, "is_available": True,
        "image_url": "https://images.unsplash.com/photo-1606664515524-ed2f786a0bd6?auto=format&fit=crop&w=1200&q=85",
        "description": "Efficient, razor-sharp compact hatchback built for effortless city parking and ultra-low fuel consumption on intercity trips with signature Audi build quality.",
        "features": ["S tronic Dual-Clutch", "Virtual Cockpit 10.25\"", "Lane Departure Warning", "Dual-Zone Climate", "Rear Cross-Traffic Alert", "Keyless Go"],
    },
    {
        "slug": "tesla-model-3-lr", "make": "Tesla", "model": "Model 3 Long Range", "category": "Electric Sedan",
        "year": 2025, "daily_price": 95, "fuel": "Electric", "transmission": "Automatic", "seats": 5,
        "horsepower": 394, "range_or_consumption": "629 km WLTP", "city": "Casablanca",
        "pickup_location": "Casablanca — Marina Showroom", "rating": 4.8, "review_count": 207, "is_available": True,
        "featured": True,
        "image_url": "https://images.unsplash.com/photo-1560958089-b8a1929cea89?auto=format&fit=crop&w=1200&q=85",
        "description": "Minimalist long-range EV with Supercharger access, Autopilot highway assistance, and whisper-quiet acoustic glass. Smart, economical, and thrilling off the line.",
        "features": ["629 km Long Range Battery", "Autopilot Suite", "15.4\" Center Touchscreen", "Acoustic Glass Cabin", "Heated Front & Rear Seats", "Sentry Mode Security"],
    },
    # More cars, so recommendations and RAG have enough variety.
    {
        "slug": "dacia-logan", "make": "Dacia", "model": "Logan", "category": "Economy",
        "year": 2024, "daily_price": 25, "fuel": "Diesel", "transmission": "Manual", "seats": 5,
        "horsepower": 95, "range_or_consumption": "4.5 L / 100 km", "city": "Casablanca",
        "pickup_location": "Casablanca — Anfa Boulevard", "rating": 4.3, "review_count": 312, "is_available": True,
        "description": "Morocco's most popular rental: a roomy, no-frills sedan with a big boot and very low running costs. Perfect for long intercity drives on a tight budget.",
        "features": ["Large 528 L Boot", "Air Conditioning", "Bluetooth Radio", "Cruise Control", "Rear Parking Sensors"],
    },
    {
        "slug": "dacia-sandero-stepway", "make": "Dacia", "model": "Sandero Stepway", "category": "Economy",
        "year": 2024, "daily_price": 30, "fuel": "Petrol", "transmission": "Manual", "seats": 5,
        "horsepower": 90, "range_or_consumption": "5.4 L / 100 km", "city": "Rabat",
        "pickup_location": "Rabat — Agdal Hub", "rating": 4.4, "review_count": 198, "is_available": True,
        "description": "Raised crossover-style hatchback with extra ground clearance for rough village roads, while staying cheap and easy to park in the medina districts.",
        "features": ["Raised Ground Clearance", "Modular Roof Bars", "Air Conditioning", "8\" Touchscreen", "Apple CarPlay & Android Auto"],
    },
    {
        "slug": "renault-clio-5", "make": "Renault", "model": "Clio 5", "category": "Economy",
        "year": 2024, "daily_price": 32, "fuel": "Diesel", "transmission": "Manual", "seats": 5,
        "horsepower": 100, "range_or_consumption": "4.1 L / 100 km", "city": "Tangier",
        "pickup_location": "Tangier — City Center", "rating": 4.5, "review_count": 176, "is_available": True,
        "description": "Modern city car with a quality cabin and excellent fuel economy. A comfortable choice for couples exploring the north and the Rif coast.",
        "features": ["Automatic Climate Control", "7\" Touchscreen", "Lane Keeping Assist", "LED Headlights", "Rear Camera"],
    },
    {
        "slug": "peugeot-208", "make": "Peugeot", "model": "208", "category": "Economy",
        "year": 2024, "daily_price": 35, "fuel": "Petrol", "transmission": "Automatic", "seats": 5,
        "horsepower": 100, "range_or_consumption": "5.6 L / 100 km", "city": "Marrakech",
        "pickup_location": "Marrakech — Gueliz Lounge", "rating": 4.5, "review_count": 141, "is_available": True,
        "description": "Stylish supermini with an automatic gearbox, a good pick for drivers who want an easy car in Marrakech traffic without paying for a premium brand.",
        "features": ["8-Speed Automatic", "3D i-Cockpit", "Air Conditioning", "Apple CarPlay & Android Auto", "Rear Parking Sensors"],
    },
    {
        "slug": "hyundai-i10", "make": "Hyundai", "model": "i10", "category": "Economy",
        "year": 2023, "daily_price": 22, "fuel": "Petrol", "transmission": "Manual", "seats": 4,
        "horsepower": 67, "range_or_consumption": "4.9 L / 100 km", "city": "Fes",
        "pickup_location": "Fes — Ville Nouvelle", "rating": 4.2, "review_count": 94, "is_available": True,
        "description": "The cheapest car in the fleet: a small, nimble city car that fits in the narrowest streets. Best for short trips around the city.",
        "features": ["Compact Size", "Air Conditioning", "Bluetooth", "USB Charging"],
    },
    {
        "slug": "kia-picanto", "make": "Kia", "model": "Picanto", "category": "Economy",
        "year": 2024, "daily_price": 24, "fuel": "Petrol", "transmission": "Automatic", "seats": 4,
        "horsepower": 67, "range_or_consumption": "5.0 L / 100 km", "city": "Agadir",
        "pickup_location": "Agadir — Beachfront Branch", "rating": 4.3, "review_count": 88, "is_available": True,
        "description": "Small automatic city car, easy to drive and park along the Agadir corniche. Great value for solo travellers and couples.",
        "features": ["Automatic Gearbox", "Air Conditioning", "8\" Touchscreen", "Rear Camera"],
    },
    {
        "slug": "toyota-yaris-hybrid", "make": "Toyota", "model": "Yaris Hybrid", "category": "Economy",
        "year": 2025, "daily_price": 40, "fuel": "Hybrid", "transmission": "Automatic", "seats": 5,
        "horsepower": 116, "range_or_consumption": "3.8 L / 100 km", "city": "Casablanca",
        "pickup_location": "Casablanca — Marina Showroom", "rating": 4.6, "review_count": 167, "is_available": True,
        "description": "Full-hybrid city car that runs on electric power in traffic jams. The lowest fuel consumption of any non-electric car in the fleet.",
        "features": ["Full Hybrid System", "Automatic Gearbox", "Adaptive Cruise Control", "Lane Tracing Assist", "Apple CarPlay & Android Auto"],
    },
    {
        "slug": "fiat-500-cabrio", "make": "Fiat", "model": "500C Cabrio", "category": "Convertible",
        "year": 2023, "daily_price": 45, "fuel": "Hybrid", "transmission": "Manual", "seats": 4,
        "horsepower": 70, "range_or_consumption": "5.3 L / 100 km", "city": "Agadir",
        "pickup_location": "Agadir — Beachfront Branch", "rating": 4.4, "review_count": 72, "is_available": True,
        "description": "Retro soft-top convertible made for sunny coastal drives from Agadir to Taghazout. Small boot, so best for light luggage.",
        "features": ["Electric Soft Top", "Mild Hybrid", "Air Conditioning", "7\" Touchscreen"],
    },
    {
        "slug": "mini-cooper-convertible", "make": "MINI", "model": "Cooper Convertible", "category": "Convertible",
        "year": 2024, "daily_price": 85, "fuel": "Petrol", "transmission": "Automatic", "seats": 4,
        "horsepower": 136, "range_or_consumption": "6.2 L / 100 km", "city": "Marrakech",
        "pickup_location": "Marrakech — Gueliz Lounge", "rating": 4.7, "review_count": 64, "is_available": True,
        "description": "Fun premium convertible with go-kart handling, ideal for a sunny weekend between Marrakech and the Ourika valley.",
        "features": ["Electric Soft Top", "Heated Seats", "Navigation", "Harman Kardon Audio", "Rear Parking Sensors"],
    },
    {
        "slug": "dacia-duster-4x4", "make": "Dacia", "model": "Duster 4x4", "category": "SUV",
        "year": 2024, "daily_price": 50, "fuel": "Diesel", "transmission": "Manual", "seats": 5,
        "horsepower": 115, "range_or_consumption": "5.3 L / 100 km", "city": "Marrakech",
        "pickup_location": "Marrakech — Gueliz Lounge", "rating": 4.6, "review_count": 289, "is_available": True,
        "description": "Affordable, tough 4x4 that handles Atlas mountain passes, gravel pistes and the road to Merzouga. The go-to choice for desert and mountain trips on a budget.",
        "features": ["4x4 Drive", "Hill Descent Control", "High Ground Clearance", "Air Conditioning", "Roof Bars"],
    },
    {
        "slug": "toyota-rav4-hybrid", "make": "Toyota", "model": "RAV4 Hybrid", "category": "SUV",
        "year": 2025, "daily_price": 90, "fuel": "Hybrid", "transmission": "Automatic", "seats": 5,
        "horsepower": 222, "range_or_consumption": "5.6 L / 100 km", "city": "Rabat",
        "pickup_location": "Rabat — Agdal Hub", "rating": 4.7, "review_count": 133, "is_available": True,
        "description": "Spacious family SUV with all-wheel drive and hybrid economy. Comfortable for long highway trips with kids and luggage.",
        "features": ["AWD-i", "Adaptive Cruise Control", "Large 580 L Boot", "Dual-Zone Climate", "Rear Camera", "Apple CarPlay & Android Auto"],
    },
    {
        "slug": "hyundai-tucson", "make": "Hyundai", "model": "Tucson", "category": "SUV",
        "year": 2024, "daily_price": 70, "fuel": "Diesel", "transmission": "Automatic", "seats": 5,
        "horsepower": 136, "range_or_consumption": "5.9 L / 100 km", "city": "Casablanca",
        "pickup_location": "Casablanca — Anfa Boulevard", "rating": 4.6, "review_count": 121, "is_available": True,
        "description": "Modern mid-size SUV with a comfortable ride and plenty of tech. A safe all-rounder for families travelling between Casablanca and Rabat.",
        "features": ["Blind Spot Monitor", "Panoramic Sunroof", "Wireless Phone Charging", "Rear Camera", "Heated Seats"],
    },
    {
        "slug": "kia-sportage", "make": "Kia", "model": "Sportage", "category": "SUV",
        "year": 2024, "daily_price": 72, "fuel": "Hybrid", "transmission": "Automatic", "seats": 5,
        "horsepower": 230, "range_or_consumption": "6.0 L / 100 km", "city": "Tangier",
        "pickup_location": "Tangier — City Center", "rating": 4.6, "review_count": 87, "is_available": False,
        "description": "Hybrid SUV with a curved dual screen and a smooth automatic gearbox. Good for exploring Chefchaouen and the northern mountains.",
        "features": ["Curved Dual Display", "Hybrid Powertrain", "Lane Following Assist", "Rear Camera", "Smart Power Tailgate"],
    },
    {
        "slug": "peugeot-3008", "make": "Peugeot", "model": "3008", "category": "SUV",
        "year": 2024, "daily_price": 75, "fuel": "Diesel", "transmission": "Automatic", "seats": 5,
        "horsepower": 130, "range_or_consumption": "5.0 L / 100 km", "city": "Fes",
        "pickup_location": "Fes — Ville Nouvelle", "rating": 4.5, "review_count": 102, "is_available": True,
        "description": "Comfortable diesel SUV with an elegant cabin and low consumption, well suited for the long drive from Fes to Ifrane and the Middle Atlas.",
        "features": ["i-Cockpit 12.3\"", "Grip Control", "Adaptive Cruise Control", "Navigation", "Rear Camera"],
    },
    {
        "slug": "range-rover-evoque", "make": "Land Rover", "model": "Range Rover Evoque", "category": "Luxury SUV",
        "year": 2024, "daily_price": 140, "fuel": "Hybrid", "transmission": "Automatic", "seats": 5,
        "horsepower": 249, "range_or_consumption": "7.5 L / 100 km", "city": "Casablanca",
        "pickup_location": "Casablanca — Marina Showroom", "rating": 4.7, "review_count": 58, "is_available": True,
        "description": "Compact luxury SUV with a premium interior and real off-road ability. Turns heads in the city and copes with mountain roads.",
        "features": ["Terrain Response", "Meridian Sound System", "ClearSight Ground View", "Panoramic Roof", "Leather Seats"],
    },
    {
        "slug": "toyota-land-cruiser", "make": "Toyota", "model": "Land Cruiser Prado", "category": "Luxury SUV",
        "year": 2024, "daily_price": 170, "fuel": "Diesel", "transmission": "Automatic", "seats": 7,
        "horsepower": 204, "range_or_consumption": "9.6 L / 100 km", "city": "Marrakech",
        "pickup_location": "Marrakech — Gueliz Lounge", "rating": 4.9, "review_count": 76, "is_available": True,
        "description": "Legendary full-size 4x4 with seven seats, built for serious desert expeditions to Erg Chebbi and the Draa valley. The most capable off-roader in the fleet.",
        "features": ["Full-Time 4WD", "Locking Center Differential", "Crawl Control", "7 Seats", "Multi-Terrain Select"],
    },
    {
        "slug": "toyota-hilux", "make": "Toyota", "model": "Hilux Double Cab", "category": "Pickup",
        "year": 2024, "daily_price": 95, "fuel": "Diesel", "transmission": "Manual", "seats": 5,
        "horsepower": 150, "range_or_consumption": "8.0 L / 100 km", "city": "Agadir",
        "pickup_location": "Agadir — Beachfront Branch", "rating": 4.6, "review_count": 49, "is_available": True,
        "description": "Rugged 4x4 pickup with an open load bed for surfboards, camping gear or equipment. Perfect for trips to the south and the Anti-Atlas.",
        "features": ["4x4 Drive", "Open Load Bed", "Rear Differential Lock", "Tow Bar", "Air Conditioning"],
    },
    {
        "slug": "dacia-jogger", "make": "Dacia", "model": "Jogger", "category": "Family Van",
        "year": 2024, "daily_price": 45, "fuel": "Petrol", "transmission": "Manual", "seats": 7,
        "horsepower": 110, "range_or_consumption": "5.7 L / 100 km", "city": "Rabat",
        "pickup_location": "Rabat — Agdal Hub", "rating": 4.4, "review_count": 115, "is_available": True,
        "description": "The cheapest seven-seater in the fleet: practical, light and economical, ideal for big families visiting relatives across the country.",
        "features": ["7 Seats", "Air Conditioning", "Roof Bars", "Rear Parking Sensors", "Cruise Control"],
    },
    {
        "slug": "mercedes-vito", "make": "Mercedes-Benz", "model": "Vito Tourer", "category": "Family Van",
        "year": 2024, "daily_price": 130, "fuel": "Diesel", "transmission": "Automatic", "seats": 9,
        "horsepower": 163, "range_or_consumption": "7.4 L / 100 km", "city": "Casablanca",
        "pickup_location": "Casablanca — Anfa Boulevard", "rating": 4.8, "review_count": 67, "is_available": True,
        "description": "Nine-seat premium van for groups, weddings and airport transfers. Lots of luggage space and comfortable seats on long journeys.",
        "features": ["9 Seats", "Rear Climate Control", "Sliding Doors Both Sides", "Rear Camera", "Large Luggage Space"],
    },
    {
        "slug": "renault-trafic", "make": "Renault", "model": "Trafic Passenger", "category": "Family Van",
        "year": 2023, "daily_price": 95, "fuel": "Diesel", "transmission": "Manual", "seats": 9,
        "horsepower": 150, "range_or_consumption": "7.0 L / 100 km", "city": "Fes",
        "pickup_location": "Fes — Ville Nouvelle", "rating": 4.4, "review_count": 41, "is_available": True,
        "description": "Affordable nine-seat minibus for group tours of the imperial cities. Simple, robust and economical.",
        "features": ["9 Seats", "Air Conditioning", "Sliding Side Door", "Bluetooth"],
    },
    {
        "slug": "renault-megane-e-tech", "make": "Renault", "model": "Megane E-Tech", "category": "Electric Sedan",
        "year": 2024, "daily_price": 80, "fuel": "Electric", "transmission": "Automatic", "seats": 5,
        "horsepower": 220, "range_or_consumption": "450 km WLTP", "city": "Rabat",
        "pickup_location": "Rabat — Agdal Hub", "rating": 4.6, "review_count": 52, "is_available": True,
        "description": "Compact electric crossover with Google built-in navigation that plans charging stops. Good for city use and the Rabat–Casablanca highway.",
        "features": ["Google Built-in", "130 kW Fast Charging", "Heat Pump", "One-Pedal Driving", "Rear Camera"],
    },
    {
        "slug": "kia-ev6", "make": "Kia", "model": "EV6", "category": "Electric Luxury",
        "year": 2024, "daily_price": 110, "fuel": "Electric", "transmission": "Automatic", "seats": 5,
        "horsepower": 325, "range_or_consumption": "506 km WLTP", "city": "Marrakech",
        "pickup_location": "Marrakech — Gueliz Lounge", "rating": 4.8, "review_count": 61, "is_available": True,
        "description": "Fast-charging electric crossover that goes from 10 to 80 percent in about 18 minutes, making the Marrakech–Casablanca trip easy without range anxiety.",
        "features": ["800V Ultra-Fast Charging", "AWD Dual Motor", "Vehicle-to-Load Power Outlet", "Head-Up Display", "Meridian Audio"],
    },
    {
        "slug": "hyundai-ioniq-5", "make": "Hyundai", "model": "Ioniq 5", "category": "Electric Luxury",
        "year": 2024, "daily_price": 105, "fuel": "Electric", "transmission": "Automatic", "seats": 5,
        "horsepower": 229, "range_or_consumption": "507 km WLTP", "city": "Tangier",
        "pickup_location": "Tangier — City Center", "rating": 4.7, "review_count": 44, "is_available": True,
        "description": "Retro-futuristic electric SUV with a flat floor, lounge-like cabin and ultra-fast charging. Very comfortable on the Tangier–Rabat highway.",
        "features": ["800V Ultra-Fast Charging", "Relaxation Seats", "Vehicle-to-Load Power Outlet", "Augmented Reality HUD", "Highway Driving Assist"],
    },
    {
        "slug": "byd-atto-3", "make": "BYD", "model": "Atto 3", "category": "Electric Sedan",
        "year": 2025, "daily_price": 70, "fuel": "Electric", "transmission": "Automatic", "seats": 5,
        "horsepower": 204, "range_or_consumption": "420 km WLTP", "city": "Casablanca",
        "pickup_location": "Casablanca — Marina Showroom", "rating": 4.5, "review_count": 39, "is_available": True,
        "description": "The most affordable electric car in the fleet, a compact SUV with a rotating screen and good range for daily city driving.",
        "features": ["Rotating 15.6\" Screen", "Panoramic Sunroof", "Heat Pump", "Adaptive Cruise Control", "360° Camera"],
    },
    {
        "slug": "bmw-320d", "make": "BMW", "model": "320d", "category": "Executive Sedan",
        "year": 2024, "daily_price": 100, "fuel": "Diesel", "transmission": "Automatic", "seats": 5,
        "horsepower": 190, "range_or_consumption": "4.8 L / 100 km", "city": "Rabat",
        "pickup_location": "Rabat — Agdal Hub", "rating": 4.7, "review_count": 81, "is_available": True,
        "description": "Sporty executive sedan with excellent diesel efficiency, popular with business travellers driving between Rabat ministries and Casablanca offices.",
        "features": ["8-Speed Steptronic", "Live Cockpit Professional", "Parking Assistant", "Leather Seats", "Adaptive LED Headlights"],
    },
    {
        "slug": "skoda-octavia", "make": "Skoda", "model": "Octavia", "category": "Executive Sedan",
        "year": 2024, "daily_price": 55, "fuel": "Diesel", "transmission": "Automatic", "seats": 5,
        "horsepower": 150, "range_or_consumption": "4.4 L / 100 km", "city": "Agadir",
        "pickup_location": "Agadir — Beachfront Branch", "rating": 4.5, "review_count": 69, "is_available": True,
        "description": "Spacious and economical sedan with one of the biggest boots in its class. A comfortable, affordable car for long trips along the Atlantic coast.",
        "features": ["Huge 600 L Boot", "DSG Automatic", "Virtual Cockpit", "Adaptive Cruise Control", "Rear Camera"],
    },
]


def get_or_create_owner(db, agency: dict) -> User:
    """Each seed agency gets its own owner account (role "agency")."""
    slug = agency["city"].lower()
    email = f"agency.{slug}@autocars.test"
    owner = db.scalar(select(User).where(User.email == email))
    if owner is None:
        owner = User(
            email=email,
            username=f"agency_{slug}",
            hashed_password=NO_LOGIN,
            full_name=agency["name"],
            role="agency",
        )
        db.add(owner)
        db.flush()  # gives the owner an id before we use it below
    elif owner.hashed_password != NO_LOGIN or owner.role != "agency":
        raise ValueError(f"Demo owner email belongs to another account: {email}")
    return owner


def seed_agencies(db) -> dict[str, Agency]:
    agencies_by_city = {}
    for data in AGENCIES:
        owner = get_or_create_owner(db, data)
        agency = db.scalar(select(Agency).where(Agency.name == data["name"]))
        if agency is None:
            agency = Agency(name=data["name"], city=data["city"], owner_id=owner.id)
            db.add(agency)
        elif agency.owner_id != owner.id:
            raise ValueError(f"Agency belongs to another owner: {agency.name}")
        agency.description = data["description"]
        agencies_by_city[data["city"]] = agency
    db.flush()
    return agencies_by_city


def seed_vehicles(db, agencies_by_city: dict[str, Agency]) -> tuple[int, int]:
    created, updated = 0, 0
    for data in VEHICLES:
        vehicle = db.scalar(select(Vehicle).where(Vehicle.slug == data["slug"]))
        if vehicle is None:
            vehicle = Vehicle(slug=data["slug"])
            db.add(vehicle)
            created += 1
        elif vehicle.agency_id != agencies_by_city[data["city"]].id:
            raise ValueError(f"Vehicle belongs to another agency: {vehicle.slug}")
        else:
            updated += 1

        for field, value in data.items():
            setattr(vehicle, field, value)
        vehicle.title = f"{data['make']} {data['model']}"
        vehicle.agency_id = agencies_by_city[data["city"]].id
    return created, updated


def main() -> None:
    with SessionLocal() as db:
        agencies = seed_agencies(db)
        created, updated = seed_vehicles(db, agencies)
        db.commit()
    print(f"Agencies: {len(agencies)} | vehicles created: {created}, updated: {updated}")


if __name__ == "__main__":
    main()

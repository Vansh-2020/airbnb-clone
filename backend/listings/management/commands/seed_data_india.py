"""Extra seed listings so every Indian state and union territory has 2-3 stays.

Compact rows are expanded into the full LISTINGS tuple format used by seed.py:
(title, city, state, lat, lng, category, property_type, room_type, guests, bedrooms, price, host, highlight)
"""

# Extra Indian hosts (username, first, last, is_host, is_superhost, city, languages, bio, demo)
INDIA_HOSTS = [
    ("harpreet", "Harpreet", "Kaur", True, True, "Amritsar", "English, Punjabi, Hindi",
     "Third-generation farmer who loves hosting guests at our family farm and city home.", False),
    ("tenzin", "Tenzin", "Bhutia", True, True, "Gangtok", "English, Nepali, Hindi",
     "Born in the hills of Sikkim. I host cosy stays across the Northeast.", False),
    ("farah", "Farah", "Mir", True, False, "Srinagar", "English, Kashmiri, Urdu",
     "Our family has run houseboats on Dal Lake for decades.", False),
    ("aniket", "Aniket", "Bose", True, False, "Kolkata", "English, Bengali, Hindi",
     "Restoring old Kolkata homes and sharing them with travellers.", False),
]

ROWS = [
    # Andhra Pradesh
    ("Coffee-hill cottage in Araku Valley", "Araku Valley", "Andhra Pradesh", 18.3273, 82.8775, "countryside", "cottage", "entire", 4, 2, 4200, "meera", "coffee plantations, tribal villages and cool valley air"),
    ("Sea-view flat on RK Beach", "Visakhapatnam", "Andhra Pradesh", 17.7231, 83.3013, "beachfront", "apartment", "entire", 4, 2, 5200, "meera", "a balcony looking straight over the Bay of Bengal"),
    # Arunachal Pradesh
    ("Monastery-view cottage in Tawang", "Tawang", "Arunachal Pradesh", 27.5861, 91.8594, "amazing-views", "cottage", "entire", 4, 2, 4800, "tenzin", "views of Tawang Monastery and snowy passes"),
    ("Bamboo homestay in Ziro Valley", "Ziro", "Arunachal Pradesh", 27.5450, 93.8300, "farms", "guesthouse", "private", 3, 1, 2600, "tenzin", "rice fields of the Apatani plateau all around"),
    # Assam
    ("Jungle lodge near Kaziranga", "Kaziranga", "Assam", 26.5775, 93.1711, "countryside", "cottage", "entire", 4, 2, 6200, "tenzin", "early-morning safaris to see one-horned rhinos"),
    ("Brahmaputra riverside apartment", "Guwahati", "Assam", 26.1445, 91.7362, "lakefront", "apartment", "entire", 4, 2, 3900, "tenzin", "sunsets over the Brahmaputra from the living room"),
    ("Stilt house on Majuli island", "Majuli", "Assam", 26.9500, 94.1667, "lakefront", "tiny_home", "entire", 2, 1, 2800, "tenzin", "a traditional Mising stilt house on the world's largest river island"),
    # Bihar
    ("Peaceful guesthouse in Bodh Gaya", "Bodh Gaya", "Bihar", 24.6961, 84.9870, "countryside", "guesthouse", "private", 2, 1, 2200, "rohan", "a short walk to the Mahabodhi Temple"),
    ("Modern flat near Gandhi Maidan", "Patna", "Bihar", 25.5941, 85.1376, "iconic-cities", "apartment", "entire", 4, 2, 3200, "rohan", "Patna's museums and the Ganga ghats nearby"),
    ("Hill-view cottage in Rajgir", "Rajgir", "Bihar", 25.0330, 85.4200, "amazing-views", "cottage", "entire", 4, 2, 3400, "rohan", "the Vishwa Shanti Stupa glowing on the hill"),
    # Chhattisgarh
    ("Waterfall cottage near Chitrakote", "Jagdalpur", "Chhattisgarh", 19.2067, 81.7000, "amazing-views", "cottage", "entire", 4, 2, 3600, "ananya", "India's widest waterfall a few minutes away"),
    ("City apartment near Telibandha Lake", "Raipur", "Chhattisgarh", 21.2514, 81.6296, "iconic-cities", "apartment", "entire", 3, 1, 2700, "ananya", "a lakeside promenade for evening walks"),
    # Gujarat
    ("Mud bhunga in the Rann of Kutch", "Dhordo", "Gujarat", 23.8380, 69.7300, "tiny-homes", "tiny_home", "entire", 3, 1, 4500, "rohan", "the white salt desert shining under a full moon"),
    ("Heritage pol house in old Ahmedabad", "Ahmedabad", "Gujarat", 23.0225, 72.5714, "design", "house", "entire", 6, 3, 5800, "rohan", "carved wooden facades in a UNESCO heritage city"),
    ("Hill cottage in Saputara", "Saputara", "Gujarat", 20.5740, 73.7470, "amazing-views", "cottage", "entire", 4, 2, 3500, "rohan", "misty Sahyadri views and a lake nearby"),
    # Haryana
    ("Designer studio in Cyber City", "Gurugram", "Haryana", 28.4595, 77.0266, "design", "apartment", "entire", 2, 1, 4200, "ananya", "a sleek studio with fast Wi-Fi and a skyline view"),
    ("Pine-forest cottage in Morni Hills", "Morni", "Haryana", 30.6950, 77.0880, "amazing-views", "cottage", "entire", 4, 2, 4400, "harpreet", "Haryana's only hill station and quiet forest trails"),
    # Jharkhand
    ("Garden house in Ranchi", "Ranchi", "Jharkhand", 23.3441, 85.3096, "countryside", "house", "entire", 6, 3, 3800, "aniket", "a leafy garden and waterfalls within a short drive"),
    ("Sunrise-point cottage in Netarhat", "Netarhat", "Jharkhand", 23.4800, 84.2700, "amazing-views", "cottage", "entire", 4, 2, 3200, "aniket", "the famous Netarhat sunrise from your porch"),
    # Madhya Pradesh
    ("Riverside haveli in Orchha", "Orchha", "Madhya Pradesh", 25.3519, 78.6400, "mansions", "hotel", "private", 2, 1, 5600, "rohan", "Bundela palaces and cenotaphs along the Betwa river"),
    ("Forest cabin in Pachmarhi", "Pachmarhi", "Madhya Pradesh", 22.4676, 78.4336, "cabins", "cabin", "entire", 4, 2, 4600, "rohan", "sal forests, caves and waterfalls of the Satpura range"),
    ("Upper Lake apartment in Bhopal", "Bhopal", "Madhya Pradesh", 23.2599, 77.4126, "lakefront", "apartment", "entire", 4, 2, 3600, "rohan", "sweeping views of Bhopal's Upper Lake"),
    # Maharashtra (adds to Mumbai and Lonavala)
    ("Strawberry farm stay in Mahabaleshwar", "Mahabaleshwar", "Maharashtra", 17.9237, 73.6586, "farms", "house", "entire", 6, 3, 6400, "ananya", "pick-your-own strawberries and valley viewpoints"),
    # Manipur
    ("Floating cottage on Loktak Lake", "Moirang", "Manipur", 24.5500, 93.7800, "lakefront", "tiny_home", "entire", 2, 1, 3400, "tenzin", "the floating phumdis of Loktak Lake at your doorstep"),
    ("Family guesthouse in Imphal", "Imphal", "Manipur", 24.8170, 93.9368, "iconic-cities", "guesthouse", "private", 3, 1, 2400, "tenzin", "home-cooked Manipuri meals and Ima Keithel market nearby"),
    # Meghalaya
    ("Pine-view cottage in Shillong", "Shillong", "Meghalaya", 25.5788, 91.8933, "amazing-views", "cottage", "entire", 4, 2, 4300, "tenzin", "pine forests and cafes of the Scotland of the East"),
    ("Cliffside stay in Sohra", "Cherrapunji", "Meghalaya", 25.2702, 91.7323, "amazing-views", "guesthouse", "entire", 4, 2, 4900, "tenzin", "living root bridges and waterfalls in the wettest place on earth"),
    ("Riverside hut near Dawki", "Dawki", "Meghalaya", 25.1880, 92.0240, "lakefront", "tiny_home", "entire", 2, 1, 3100, "tenzin", "the crystal-clear Umngot river where boats seem to float on air"),
    # Mizoram
    ("Hilltop apartment in Aizawl", "Aizawl", "Mizoram", 23.7271, 92.7176, "amazing-views", "apartment", "entire", 4, 2, 3300, "tenzin", "a ridge-top city view stretching across green hills"),
    ("Forest cabin at Reiek", "Reiek", "Mizoram", 23.7000, 92.6200, "cabins", "cabin", "entire", 3, 1, 2900, "tenzin", "a traditional Mizo village and peak just outside"),
    # Nagaland
    ("Heritage guesthouse in Kohima", "Kohima", "Nagaland", 25.6751, 94.1086, "countryside", "guesthouse", "private", 3, 1, 2700, "tenzin", "the Hornbill Festival grounds a short drive away"),
    ("Trekker's cabin near Dzukou Valley", "Viswema", "Nagaland", 25.5700, 94.1500, "cabins", "cabin", "entire", 4, 2, 3000, "tenzin", "the trailhead to the lily-filled Dzukou Valley"),
    # Odisha
    ("Beach house on Puri's golden sands", "Puri", "Odisha", 19.8135, 85.8312, "beachfront", "house", "entire", 6, 3, 5200, "aniket", "the Jagannath Temple and a long sandy beach nearby"),
    ("Lakeside cottage on Chilika", "Satapada", "Odisha", 19.7167, 85.3167, "lakefront", "cottage", "entire", 4, 2, 3900, "aniket", "boat rides to spot Irrawaddy dolphins at dawn"),
    ("Temple-city flat in Bhubaneswar", "Bhubaneswar", "Odisha", 20.2961, 85.8245, "iconic-cities", "apartment", "entire", 4, 2, 3300, "aniket", "ancient temples and Odia food streets close by"),
    # Punjab
    ("Haveli stay near the Golden Temple", "Amritsar", "Punjab", 31.6340, 74.8723, "iconic-cities", "house", "entire", 6, 3, 5400, "harpreet", "a ten-minute walk to the Golden Temple"),
    ("Mustard-field farmstay near Ludhiana", "Ludhiana", "Punjab", 30.9010, 75.8573, "farms", "house", "entire", 8, 4, 6200, "harpreet", "tractor rides, fresh lassi and makki di roti on the farm"),
    # Sikkim
    ("Mountain-view apartment in Gangtok", "Gangtok", "Sikkim", 27.3389, 88.6065, "amazing-views", "apartment", "entire", 4, 2, 4500, "tenzin", "Kanchenjunga views over MG Marg"),
    ("Kanchenjunga-facing cottage in Pelling", "Pelling", "Sikkim", 27.3000, 88.2333, "amazing-views", "cottage", "entire", 4, 2, 5200, "tenzin", "sunrise on Kanchenjunga straight from bed"),
    ("Snow-valley cabin in Lachung", "Lachung", "Sikkim", 27.6890, 88.7430, "skiing", "cabin", "entire", 6, 3, 6800, "tenzin", "Yumthang Valley and snow at Zero Point in winter"),
    # Tamil Nadu (adds to Ooty)
    ("Lakeside cottage in Kodaikanal", "Kodaikanal", "Tamil Nadu", 10.2381, 77.4892, "lakefront", "cottage", "entire", 4, 2, 5600, "meera", "a stroll from Kodaikanal Lake and pine forests"),
    ("ECR beach villa with pool", "Chennai", "Tamil Nadu", 12.8000, 80.2400, "amazing-pools", "villa", "entire", 8, 4, 14500, "meera", "a private pool steps from the East Coast Road beach"),
    # Telangana
    ("Designer villa in Jubilee Hills", "Hyderabad", "Telangana", 17.4326, 78.4071, "design", "villa", "entire", 8, 4, 12500, "farah", "a modern villa with a garden in Hyderabad's poshest area"),
    ("Old City apartment near Charminar", "Hyderabad", "Telangana", 17.3616, 78.4747, "iconic-cities", "apartment", "entire", 4, 2, 3600, "farah", "biryani spots and Laad Bazaar bangles around the corner"),
    ("Forest retreat in Ananthagiri Hills", "Vikarabad", "Telangana", 17.3100, 77.8600, "countryside", "cottage", "entire", 4, 2, 4200, "farah", "coffee estates and trekking trails near the city"),
    # Tripura
    ("Garden house in Agartala", "Agartala", "Tripura", 23.8315, 91.2868, "countryside", "house", "entire", 5, 2, 3000, "tenzin", "Ujjayanta Palace and tea gardens nearby"),
    ("Lake-palace view cottage at Neermahal", "Melaghar", "Tripura", 23.5000, 91.3200, "lakefront", "cottage", "entire", 4, 2, 3200, "tenzin", "the Neermahal water palace across Rudrasagar Lake"),
    # Uttar Pradesh
    ("Ghat-side guesthouse in Varanasi", "Varanasi", "Uttar Pradesh", 25.3109, 83.0107, "iconic-cities", "guesthouse", "private", 2, 1, 3100, "rohan", "the evening Ganga aarti from the rooftop"),
    ("Taj-view apartment in Agra", "Agra", "Uttar Pradesh", 27.1751, 78.0421, "amazing-views", "apartment", "entire", 4, 2, 5900, "rohan", "the Taj Mahal visible from the terrace"),
    ("Nawabi haveli in Lucknow", "Lucknow", "Uttar Pradesh", 26.8467, 80.9462, "mansions", "house", "entire", 8, 4, 8900, "rohan", "Awadhi architecture and kebab trails in old Lucknow"),
    # Uttarakhand (adds to Rishikesh)
    ("Lake-view cottage in Nainital", "Nainital", "Uttarakhand", 29.3919, 79.4542, "lakefront", "cottage", "entire", 4, 2, 5800, "kabir", "Naini Lake boating and Mall Road a short walk away"),
    ("Ski chalet in Auli", "Auli", "Uttarakhand", 30.5286, 79.5660, "skiing", "cabin", "entire", 6, 3, 9800, "kabir", "ski slopes and Nanda Devi views from the deck"),
    ("Colonial cottage in Mussoorie", "Mussoorie", "Uttarakhand", 30.4598, 78.0644, "amazing-views", "cottage", "entire", 4, 2, 6200, "kabir", "Doon Valley views and Landour's bakeries nearby"),
    # West Bengal
    ("Tea-estate bungalow in Darjeeling", "Darjeeling", "West Bengal", 27.0410, 88.2663, "countryside", "house", "entire", 6, 3, 7400, "aniket", "toy-train rides and first-flush tea on the veranda"),
    ("Heritage home in North Kolkata", "Kolkata", "West Bengal", 22.5726, 88.3639, "design", "house", "entire", 6, 3, 5200, "aniket", "red-oxide floors, shuttered windows and a courtyard"),
    ("Mangrove cottage in the Sundarbans", "Gosaba", "West Bengal", 21.9497, 89.1833, "lakefront", "cottage", "entire", 4, 2, 4600, "aniket", "boat safaris through tiger country"),
    # Andaman & Nicobar Islands
    ("Beach villa on Havelock Island", "Swaraj Dweep", "Andaman and Nicobar Islands", 11.9761, 92.9876, "tropical", "villa", "entire", 4, 2, 13500, "meera", "Radhanagar beach and snorkelling reefs nearby"),
    ("Coconut-grove cottage on Neil Island", "Shaheed Dweep", "Andaman and Nicobar Islands", 11.8300, 93.0300, "tropical", "cottage", "entire", 3, 1, 7200, "meera", "cycling to quiet beaches and natural rock bridges"),
    # Chandigarh
    ("Modernist apartment in Sector 17", "Chandigarh", "Chandigarh", 30.7333, 76.7794, "design", "apartment", "entire", 4, 2, 3800, "harpreet", "Le Corbusier's planned city and its rose garden"),
    ("Sukhna Lake garden house", "Chandigarh", "Chandigarh", 30.7420, 76.8188, "lakefront", "house", "entire", 6, 3, 5600, "harpreet", "morning walks along Sukhna Lake"),
    # Dadra and Nagar Haveli and Daman and Diu
    ("Fort-side beach house in Diu", "Diu", "Dadra and Nagar Haveli and Daman and Diu", 20.7144, 70.9874, "beachfront", "house", "entire", 6, 3, 5400, "rohan", "Portuguese forts and the quiet Nagoa beach"),
    ("Sea-facing flat in Daman", "Daman", "Dadra and Nagar Haveli and Daman and Diu", 20.3974, 72.8328, "beachfront", "apartment", "entire", 4, 2, 3600, "rohan", "Devka beach and seafood shacks nearby"),
    ("Riverside cottage in Silvassa", "Silvassa", "Dadra and Nagar Haveli and Daman and Diu", 20.2766, 73.0083, "countryside", "cottage", "entire", 4, 2, 3200, "rohan", "forest walks along the Damanganga river"),
    # Delhi
    ("Hauz Khas design loft", "New Delhi", "Delhi", 28.5494, 77.2001, "design", "apartment", "entire", 2, 1, 5200, "ananya", "a deer park, lake and cafes outside your door"),
    ("Colonial bungalow in Lutyens' Delhi", "New Delhi", "Delhi", 28.6000, 77.2100, "mansions", "villa", "entire", 10, 5, 24500, "ananya", "a lawned colonial bungalow near India Gate"),
    ("Farmhouse with pool in Chhatarpur", "New Delhi", "Delhi", 28.5000, 77.1700, "amazing-pools", "villa", "entire", 12, 5, 21500, "ananya", "a private pool and lawns for big get-togethers"),
    # Jammu & Kashmir
    ("Luxury houseboat on Dal Lake", "Srinagar", "Jammu and Kashmir", 34.0837, 74.7973, "lakefront", "hotel", "private", 2, 1, 6800, "farah", "shikara rides and walnut-wood carvings on Dal Lake"),
    ("Ski cabin in Gulmarg", "Gulmarg", "Jammu and Kashmir", 34.0484, 74.3805, "skiing", "cabin", "entire", 6, 3, 11800, "farah", "the Gulmarg Gondola and powder snow in winter"),
    ("Riverside cottage in Pahalgam", "Pahalgam", "Jammu and Kashmir", 34.0161, 75.3150, "countryside", "cottage", "entire", 4, 2, 6200, "farah", "the Lidder river and Betaab Valley nearby"),
    # Ladakh
    ("Mud-brick guesthouse in Leh", "Leh", "Ladakh", 34.1526, 77.5771, "amazing-views", "guesthouse", "private", 2, 1, 3900, "tenzin", "Leh Palace and Shanti Stupa views from the roof"),
    ("Lakeside camp-cabin at Pangong", "Spangmik", "Ladakh", 33.7595, 78.6674, "lakefront", "tiny_home", "entire", 2, 1, 6900, "tenzin", "the ever-changing blues of Pangong Tso"),
    ("Desert cottage in Nubra Valley", "Hunder", "Ladakh", 34.6000, 77.5500, "countryside", "cottage", "entire", 4, 2, 5100, "tenzin", "sand dunes and double-humped camels in the mountains"),
    # Lakshadweep
    ("Lagoon cottage on Agatti", "Agatti", "Lakshadweep", 10.8500, 72.1900, "tropical", "cottage", "entire", 3, 1, 12500, "meera", "a turquoise lagoon and coral reefs at your door"),
    ("Beach hut on Bangaram", "Bangaram", "Lakshadweep", 10.9400, 72.2850, "tropical", "tiny_home", "entire", 2, 1, 15800, "meera", "an uninhabited-feeling teardrop island"),
    # Puducherry (adds to the French Quarter townhouse)
    ("Eco cottage in Auroville", "Auroville", "Puducherry", 12.0052, 79.8069, "design", "cottage", "entire", 3, 1, 4300, "meera", "earth-built architecture and the Matrimandir nearby"),
]

PHOTO_KIND = {
    "beachfront": "beach", "tropical": "beach", "amazing-pools": "villa", "mansions": "villa",
    "cabins": "cabin", "skiing": "cabin", "treehouses": "cabin", "tiny-homes": "cabin",
    "iconic-cities": "apartment", "lakefront": "house", "countryside": "house", "farms": "house",
    "design": "house", "amazing-views": "house",
}

AMENITIES_BY_CATEGORY = {
    "beachfront": ["Wifi", "Kitchen", "Air conditioning", "Beachfront", "Free parking on premises"],
    "tropical": ["Wifi", "Air conditioning", "Beachfront", "Breakfast", "Garden"],
    "amazing-pools": ["Wifi", "Pool", "Kitchen", "Air conditioning", "Garden", "Free parking on premises", "BBQ grill"],
    "mansions": ["Wifi", "Air conditioning", "Kitchen", "Garden", "Breakfast", "Free parking on premises"],
    "cabins": ["Wifi", "Heating", "Indoor fireplace", "Mountain view", "Kitchen"],
    "skiing": ["Wifi", "Heating", "Indoor fireplace", "Mountain view", "Hot tub", "Kitchen"],
    "tiny-homes": ["Wifi", "Breakfast", "Garden"],
    "iconic-cities": ["Wifi", "Kitchen", "Air conditioning", "TV", "Washer", "Dedicated workspace"],
    "lakefront": ["Wifi", "Waterfront", "Kitchen", "Breakfast", "Garden"],
    "countryside": ["Wifi", "Kitchen", "Garden", "Breakfast", "Free parking on premises"],
    "farms": ["Wifi", "Kitchen", "Garden", "BBQ grill", "Breakfast", "Free parking on premises"],
    "design": ["Wifi", "Kitchen", "Air conditioning", "Dedicated workspace", "Washer", "TV"],
    "amazing-views": ["Wifi", "Kitchen", "Mountain view", "Heating", "Garden"],
}


def india_listings():
    """Expand ROWS into the full tuple format used by seed.py's LISTINGS."""
    rows = []
    for (title, city, state, lat, lng, cat, ptype, rtype, guests, bedrooms, price, host, highlight) in ROWS:
        beds = max(bedrooms, (guests + 1) // 2)
        baths = max(1, bedrooms - 1) if bedrooms > 2 else 1
        cleaning = int(round(price * 0.12, -2))
        rows.append((
            title, city, state, "India", lat, lng, cat, ptype, rtype, guests, bedrooms, beds, baths,
            price, cleaning, host, PHOTO_KIND[cat], AMENITIES_BY_CATEGORY[cat], highlight,
        ))
    return rows

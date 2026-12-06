import { db } from './db.ts';

interface SeedLocation {
  slug: string;
  name_en: string;
  name_ta: string;
  pincode: string;
  delivery_charge: number;
  free_delivery_above: number;
  estimated_minutes: string;
  icon_key: string;
  description_en: string;
  description_ta: string;
}

interface SeedCategory {
  slug: string;
  name_en: string;
  name_ta: string;
  icon_key: string;
  image_url: string;
  sort_order: number;
}

interface SeedProductSpec {
  categorySlug: string;
  name_en: string;
  name_ta: string;
  unit: string;
  price: number;
  mrp: number;
  stock?: number;
  featured?: boolean;
  description_en?: string;
}

const IMG_GROCERY = '/src/assets/images/cat_grocery_spices_1796351836465.jpg';
const IMG_VEG_FRUIT = '/src/assets/images/cat_vegetables_fruits_1796351837135.jpg';
const IMG_FOOD = '/src/assets/images/cat_south_indian_food_1796351837978.jpg';
const IMG_SNACKS_BAKERY = '/src/assets/images/cat_snacks_sweets_bakery_1796351838856.jpg';
const IMG_DAIRY_MEAT = '/src/assets/images/cat_dairy_meat_drinks_1796351840114.jpg';

const LOCATIONS: SeedLocation[] = [
  {
    slug: 'edappadi',
    name_en: 'Edappadi',
    name_ta: 'எடப்பாடி',
    pincode: '637101',
    delivery_charge: 15,
    free_delivery_above: 399,
    estimated_minutes: '20-30 mins',
    icon_key: 'temple',
    description_en: 'Main hub — Express town-wide delivery across all wards & bazaar streets.',
    description_ta: 'முதன்மை சேவை மையம் — நகரின் அனைத்து பகுதிகளுக்கும் விரைவு டெலிவரி.',
  },
  {
    slug: 'poolampatti',
    name_en: 'Poolampatti',
    name_ta: 'பூலாம்பட்டி',
    pincode: '637107',
    delivery_charge: 25,
    free_delivery_above: 499,
    estimated_minutes: '30-40 mins',
    icon_key: 'river',
    description_en: 'Cauvery riverside & surrounding residential streets delivery.',
    description_ta: 'காவிரி கரையோரம் மற்றும் சுற்றியுள்ள பகுதிகளுக்கு விரைவு சேவை.',
  },
  {
    slug: 'sankagiri',
    name_en: 'Sankagiri',
    name_ta: 'சங்ககிரி',
    pincode: '637301',
    delivery_charge: 25,
    free_delivery_above: 499,
    estimated_minutes: '30-45 mins',
    icon_key: 'fort',
    description_en: 'Sankagiri Fort, Main Road, and highway commercial & home zones.',
    description_ta: 'சங்ககிரி கோட்டை, மெயின் ரோடு மற்றும் குடியிருப்பு பகுதிகள்.',
  },
  {
    slug: 'konganapuram',
    name_en: 'Konganapuram',
    name_ta: 'கொங்கணாபுரம்',
    pincode: '637102',
    delivery_charge: 20,
    free_delivery_above: 449,
    estimated_minutes: '25-35 mins',
    icon_key: 'market',
    description_en: 'Konganapuram town market, bus stand & nearby village routes.',
    description_ta: 'கொங்கணாபுரம் சந்தை, பேருந்து நிலையம் மற்றும் அருகிலுள்ள பகுதிகள்.',
  },
  {
    slug: 'jalakandapuram',
    name_en: 'Jalakandapuram',
    name_ta: 'ஜலகண்டாபுரம்',
    pincode: '636501',
    delivery_charge: 30,
    free_delivery_above: 499,
    estimated_minutes: '35-45 mins',
    icon_key: 'hills',
    description_en: 'Jalakandapuram town center, weaver streets & residential colonies.',
    description_ta: 'ஜலகண்டாபுரம் நகரம் மற்றும் அனைத்து குடியிருப்பு பகுதிகள்.',
  },
];

const CATEGORIES: SeedCategory[] = [
  { slug: 'grocery', name_en: 'Grocery', name_ta: 'மளிகை', icon_key: 'shopping-bag', image_url: IMG_GROCERY, sort_order: 1 },
  { slug: 'vegetables', name_en: 'Vegetables', name_ta: 'காய்கறிகள்', icon_key: 'carrot', image_url: IMG_VEG_FRUIT, sort_order: 2 },
  { slug: 'fruits', name_en: 'Fruits', name_ta: 'பழங்கள்', icon_key: 'apple', image_url: IMG_VEG_FRUIT, sort_order: 3 },
  { slug: 'food', name_en: 'Food', name_ta: 'உணவு', icon_key: 'food-plate', image_url: IMG_FOOD, sort_order: 4 },
  { slug: 'snacks', name_en: 'Snacks', name_ta: 'தின்பண்டங்கள்', icon_key: 'chips-packet', image_url: IMG_SNACKS_BAKERY, sort_order: 5 },
  { slug: 'bakery', name_en: 'Bakery', name_ta: 'பேக்கரி', icon_key: 'bread', image_url: IMG_SNACKS_BAKERY, sort_order: 6 },
  { slug: 'dairy', name_en: 'Dairy', name_ta: 'பால் பொருட்கள்', icon_key: 'milk-bottle', image_url: IMG_DAIRY_MEAT, sort_order: 7 },
  { slug: 'cool-drinks', name_en: 'Cool Drinks', name_ta: 'குளிர்பானங்கள்', icon_key: 'juice-bottle', image_url: IMG_DAIRY_MEAT, sort_order: 8 },
  { slug: 'sweets', name_en: 'Sweets', name_ta: 'இனிப்புகள்', icon_key: 'indian-sweets', image_url: IMG_SNACKS_BAKERY, sort_order: 9 },
  { slug: 'ice-cream', name_en: 'Ice Cream', name_ta: 'ஐஸ்கிரீம்', icon_key: 'ice-cream-cone', image_url: IMG_DAIRY_MEAT, sort_order: 10 },
  { slug: 'meat-seafood', name_en: 'Meat & Seafood', name_ta: 'இறைச்சி & கடல் உணவு', icon_key: 'chicken', image_url: IMG_DAIRY_MEAT, sort_order: 11 },
  { slug: 'household', name_en: 'Household', name_ta: 'வீட்டு உபயோகம்', icon_key: 'cleaning-products', image_url: IMG_GROCERY, sort_order: 12 },
  { slug: 'personal-care', name_en: 'Personal Care', name_ta: 'தனிப்பட்ட பராமரிப்பு', icon_key: 'shampoo-bottle', image_url: IMG_GROCERY, sort_order: 13 },
  { slug: 'stationery', name_en: 'Stationery', name_ta: 'எழுதுபொருள்', icon_key: 'notebook-pen', image_url: IMG_GROCERY, sort_order: 14 },
];

type TupleSpec = [string, string, string, number, number, boolean?];

function buildCategoryProducts(categorySlug: string, items: TupleSpec[]): SeedProductSpec[] {
  return items.map(([name_en, name_ta, unit, price, mrp, featured]) => ({
    categorySlug,
    name_en,
    name_ta,
    unit,
    price,
    mrp,
    featured: Boolean(featured),
  }));
}

function getAllSeedProducts(): SeedProductSpec[] {
  const grocery: TupleSpec[] = [
    ['Raw Rice (Pacharisi)', 'பச்சரிசி', '1 kg', 58, 65],
    ['Raw Rice (Pacharisi) Family Pack', 'பச்சரிசி குடும்ப பேக்', '5 kg', 280, 315],
    ['Ponni Boiled Rice', 'பொன்னி புழுங்கல் அரிசி', '1 kg', 68, 76, true],
    ['Ponni Boiled Rice Premium', 'பொன்னி அரிசி பிரீமியம்', '5 kg', 335, 375, true],
    ['Ponni Rice Bag', 'பொன்னி அரிசி மூட்டை', '10 kg', 660, 730],
    ['Idly Rice (Salem Special)', 'சேலம் இட்லி அரிசி', '1 kg', 54, 62],
    ['Idly Rice Value Pack', 'இட்லி அரிசி', '5 kg', 260, 295],
    ['Basmati Rice Classic', 'பாஸ்மதி அரிசி', '1 kg', 128, 148, true],
    ['Basmati Rice Long Grain', 'நீள பாஸ்மதி அரிசி', '5 kg', 620, 690],
    ['Seeraga Samba Rice', 'சீரக சம்பா அரிசி', '1 kg', 112, 128],
    ['Whole Wheat Grains', 'முழு கோதுமை', '1 kg', 46, 54],
    ['Chakki Fresh Wheat Atta', 'கோதுமை மாவு', '1 kg', 56, 64],
    ['Chakki Fresh Wheat Atta', 'கோதுமை மாவு', '5 kg', 268, 305],
    ['Refined Maida Flour', 'மைதா மாவு', '500 g', 30, 35],
    ['Refined Maida Flour', 'மைதா மாவு', '1 kg', 56, 64],
    ['Bombay Rava (Sooji)', 'ரவை', '500 g', 34, 40],
    ['Roasted Rava (Sooji)', 'வறுத்த ரவை', '1 kg', 66, 75],
    ['Wheat Rava (Samba)', 'கோதுமை ரவை', '500 g', 42, 48],
    ['Mixed Dhal Combo Pack', 'கலவை பருப்பு', '1 kg', 148, 168],
    ['Toor Dhal (Thuvaram Paruppu)', 'துவரம் பருப்பு', '500 g', 86, 98, true],
    ['Toor Dhal Premium', 'துவரம் பருப்பு பிரீமியம்', '1 kg', 168, 190],
    ['Urad Dhal Whole (Ulundhu)', 'முழு உளுத்தம் பருப்பு', '500 g', 78, 90],
    ['Urad Dhal Split', 'உடைத்த உளுத்தம் பருப்பு', '1 kg', 152, 174],
    ['Moong Dhal (Pasi Paruppu)', 'பாசிப் பருப்பு', '500 g', 68, 78],
    ['Moong Dhal Premium', 'பாசிப் பருப்பு', '1 kg', 132, 150],
    ['Chana Dhal (Kadalai Paruppu)', 'கடலைப் பருப்பு', '500 g', 54, 64],
    ['Chana Dhal', 'கடலைப் பருப்பு', '1 kg', 105, 120],
    ['Fried Gram (Pottukadalai)', 'பொட்டுக்கடலை', '500 g', 62, 72],
    ['White Crystal Sugar', 'சர்க்கரை', '1 kg', 46, 52],
    ['White Crystal Sugar Pack', 'சர்க்கரை', '2 kg', 90, 102],
    ['Iodized Free-Flow Salt', 'தூள் உப்பு', '1 kg', 24, 28],
    ['Crystal Rock Salt (Kalluppu)', 'கல் உப்பு', '1 kg', 18, 22],
    ['Country Jaggery (Vellam)', 'நாட்டு வெல்லம்', '500 g', 48, 56],
    ['Organic Palm Jaggery (Karupatti)', 'கருப்பட்டி', '500 g', 115, 135],
    ['Nattu Sakkarai (Cane Sugar)', 'நாட்டு சர்க்கரை', '500 g', 55, 65],
    ['Cold Pressed Groundnut Oil', 'செக்கு கடலை எண்ணெய்', '1 L', 215, 245, true],
    ['Groundnut Oil Economy Can', 'கடலை எண்ணெய்', '5 L', 1040, 1180],
    ['Refined Sunflower Oil', 'சூரியகாந்தி எண்ணெய்', '1 L', 142, 165],
    ['Refined Sunflower Oil Pouch', 'சூரியகாந்தி எண்ணெய்', '2 L', 278, 320],
    ['Pure Coconut Oil', 'சுத்தமான தேங்காய் எண்ணெய்', '500 ml', 128, 145],
    ['Cold Pressed Coconut Oil', 'செக்கு தேங்காய் எண்ணெய்', '1 L', 248, 280],
    ['Gingelly Oil (Nallennai)', 'நல்லெண்ணெய்', '500 ml', 195, 220],
    ['Pure Cow Ghee Jar', 'சுத்தமான பசு நெய்', '200 ml', 155, 175],
    ['Pure Cow Ghee Family Jar', 'பசு நெய்', '500 ml', 368, 415],
    ['Erode Turmeric Powder', 'ஈரோடு மஞ்சள் தூள்', '100 g', 34, 40],
    ['Turmeric Powder Pack', 'மஞ்சள் தூள்', '250 g', 78, 92],
    ['Guntur Red Chilli Powder', 'மிளகாய் தூள்', '100 g', 44, 52],
    ['Red Chilli Powder Pack', 'மிளகாய் தூள்', '250 g', 102, 118],
    ['Coriander Powder (Malli Thool)', 'மல்லி தூள்', '100 g', 28, 34],
    ['Coriander Powder Pack', 'மல்லி தூள்', '250 g', 64, 76],
    ['Sambar Powder Homemade Style', 'சாம்பார் பொடி', '200 g', 74, 86],
    ['Whole Black Pepper', 'கருமிளகு', '100 g', 96, 112],
    ['Black Pepper Powder', 'மிளகு தூள்', '50 g', 54, 64],
    ['Cumin Seeds (Jeeragam)', 'சீரகம்', '100 g', 58, 68],
    ['Fennel Seeds (Sombu)', 'சோம்பு', '100 g', 42, 50],
    ['Black Mustard Seeds (Kadugu)', 'கடுகு', '100 g', 22, 26],
    ['Fenugreek Seeds (Vendhayam)', 'வெந்தயம்', '100 g', 24, 28],
    ['Seedless Tamarind (Puli)', 'புளி', '500 g', 88, 104],
    ['Old Tamarind Pack', 'பழைய புளி', '1 kg', 172, 198],
    ['Penne Durum Pasta', 'பாஸ்தா', '400 g', 68, 80],
    ['Macaroni Elbow Pasta', 'மக்ரோனி பாஸ்தா', '400 g', 62, 74],
    ['Instant Masala Noodles', 'மசாலா நூடுல்ஸ்', '4 Pack (280 g)', 54, 60],
    ['Hakka Veg Noodles', 'வெஜ் நூடுல்ஸ்', '200 g', 42, 50],
    ['Roasted Vermicelli (Semiya)', 'சேமியா', '400 g', 46, 54],
    ['Ragi Vermicelli', 'ராகி சேமியா', '400 g', 52, 62],
    ['Assam Strong Dust Tea', 'டீ தூள்', '250 g', 112, 128],
    ['Nilgiris Leaf Tea', 'நீலகிரி தேயிலை', '500 g', 210, 240],
    ['South Indian Filter Coffee Powder', 'பில்டர் காபி தூள்', '200 g', 118, 135],
    ['Instant Coffee Jar', 'இன்ஸ்டன்ட் காபி', '100 g', 175, 198],
    ['Mixed Fruit Jam', 'மிக்ஸ்ட் ஃப்ரூட் ஜாம்', '200 g', 78, 88],
    ['Mixed Fruit Jam Family Bottle', 'பழ ஜாம்', '500 g', 168, 190],
    ['Pure Forest Honey', 'சுத்தமான தேன்', '250 g', 142, 165],
    ['Pure Forest Honey', 'சுத்தமான தேன்', '500 g', 268, 310],
    ['Whole Cashew Nuts (Mundhiri)', 'முந்திரி பருப்பு', '100 g', 105, 125],
    ['California Almonds (Badam)', 'பாதாம் பருப்பு', '100 g', 98, 118],
    ['Golden Seedless Raisins', 'உலர் திராட்சை', '100 g', 48, 58],
    ['Seedless Dates Pack', 'பேரீச்சம்பழம்', '500 g', 138, 165],
    ['Mixed Dry Fruits Pack', 'உலர் பழங்கள் கலவை', '250 g', 245, 285],
  ];

  const snacks: TupleSpec[] = [
    ['Classic Salted Potato Chips', 'உருளைக்கிழங்கு சிப்ஸ்', '100 g', 42, 50],
    ['Spicy Masala Potato Chips', 'மசாலா உருளைக்கிழங்கு சிப்ஸ்', '100 g', 44, 52],
    ['Nendran Banana Chips (Yellow)', 'நேந்திரம் வாழைக்காய் சிப்ஸ்', '200 g', 88, 102, true],
    ['Pepper Banana Chips', 'மிளகு வாழைக்காய் சிப்ஸ்', '200 g', 92, 108],
    ['Madras Spicy Mixture', 'கார மிக்சர்', '250 g', 74, 86, true],
    ['Salem Special Boondi Mixture', 'சேலம் ஸ்பெஷல் மிக்சர்', '500 g', 142, 165],
    ['Kai Murukku (Hand-Twisted)', 'கை முறுக்கு', '200 g', 78, 92],
    ['Butter Murukku', 'வெண்ணெய் முறுக்கு', '200 g', 72, 85],
    ['Thenkuzhal Murukku', 'தேன்குழல் முறுக்கு', '250 g', 82, 96],
    ['Crispy Thattai', 'தட்டை', '200 g', 68, 80],
    ['Pepper Garlic Thattai', 'பூண்டு தட்டை', '200 g', 72, 84],
    ['Uppu Seedai (Crispy)', 'உப்பு சீடை', '200 g', 76, 88],
    ['Vella Seedai (Sweet)', 'வெல்ல சீடை', '200 g', 84, 98],
    ['Onion Ribbon Pakoda', 'வெங்காய பக்கோடா', '200 g', 68, 78],
    ['Cashew Ribbon Pakoda', 'முந்திரி பக்கோடா', '200 g', 96, 112],
    ['Butter Salted Popcorn', 'வெண்ணெய் பாப்கார்ன்', '90 g', 35, 42],
    ['Caramel Sweet Popcorn', 'கேரமல் பாப்கார்ன்', '90 g', 45, 55],
    ['Marie Gold Tea Biscuits', 'மேரி பிஸ்கட்', '250 g', 38, 42],
    ['Milk Bikis Family Pack', 'மில்க் பிக்கிஸ் பிஸ்கட்', '200 g', 42, 48],
    ['Butter Cashew Cookies', 'முந்திரி குக்கீஸ்', '200 g', 68, 80],
    ['Choco Chip Cookies', 'சோக்கோ சிப் குக்கீஸ்', '150 g', 58, 68],
    ['Chocolate Cream Biscuits', 'சாக்லேட் கிரீம் பிஸ்கட்', '150 g', 34, 40],
    ['Orange Cream Biscuits', 'ஆரஞ்சு கிரீம் பிஸ்கட்', '150 g', 30, 35],
    ['Milk Chocolate Bar', 'மில்க் சாக்லேட்', '55 g', 48, 55],
    ['Fruit & Nut Chocolate Bar', 'பழம் மற்றும் நட்ஸ் சாக்லேட்', '80 g', 92, 105],
    ['Assorted Fruit Candies Jar', 'பழ மிட்டாய்', '200 g', 52, 62],
    ['Mango & Tamarind Candies', 'மாங்காய் புளி மிட்டாய்', '150 g', 40, 48],
    ['Chocolate Cream Wafers', 'சாக்லேட் வேபர்ஸ்', '110 g', 44, 52],
    ['Strawberry Wafers Pack', 'ஸ்ட்ராபெர்ரி வேபர்ஸ்', '110 g', 44, 52],
    ['Masala Munch Kurkure', 'மசாலா குர்குரே', '85 g', 20, 20],
    ['Green Chutney Kurkure', 'சட்னி குர்குரே', '85 g', 20, 20],
    ['Crispy Veg Puff (2 pcs)', 'வெஜ் பஃப்ஸ்', '2 pcs', 38, 44],
    ['Masala Egg Puff (2 pcs)', 'முட்டை பஃப்ஸ்', '2 pcs', 48, 56],
    ['Hot Onion Samosa (4 pcs)', 'வெங்காய சமோசா', '4 pcs', 44, 52],
    ['Punjabi Potato Samosa (2 pcs)', 'உருளை சமோசா', '2 pcs', 36, 42],
    ['Vanilla Tea Slice Cake', 'வெண்ணிலா கேக்', '150 g', 48, 56],
    ['Plum Fruit Cake Pack', 'பிளம் கேக்', '200 g', 74, 86],
    ['Chocolate Glazed Donut', 'சாக்லேட் டோனட்', '2 pcs', 64, 75],
  ];

  const vegetables: TupleSpec[] = [
    ['Country Tomato (Nattu Thakkali)', 'நாட்டு தக்காளி', '500 g', 22, 28, true],
    ['Apple Tomato (Bangalore)', 'பெங்களூர் தக்காளி', '1 kg', 42, 52],
    ['Big Onion (Bellary)', 'பெரிய வெங்காயம்', '1 kg', 44, 54, true],
    ['Salem Small Onion (Sambar)', 'சின்ன வெங்காயம்', '500 g', 48, 58, true],
    ['Ooty Potato (Urulai)', 'உருளைக்கிழங்கு', '1 kg', 38, 46],
    ['Baby Potato', 'சின்ன உருளைக்கிழங்கு', '500 g', 28, 34],
    ['Ooty Fresh Carrot', 'ஊட்டி கேரட்', '500 g', 36, 44],
    ['Fresh French Beans', 'பீன்ஸ்', '250 g', 26, 32],
    ['Green Cabbage', 'முட்டைக்கோஸ்', '1 pc (~700g)', 32, 40],
    ['Fresh Cauliflower', 'காலிஃபிளவர்', '1 pc', 42, 50],
    ['Purple Striped Brinjal', 'கத்திரிக்காய்', '500 g', 32, 40],
    ['Tender Ladies Finger (Vendakkai)', 'வெண்டைக்காய்', '500 g', 34, 42],
    ['Fresh Drumstick (Murungakkai)', 'முருங்கைக்காய்', '250 g (4-5 pcs)', 32, 40],
    ['Spicy Green Chilli', 'பச்சை மிளகாய்', '100 g', 12, 16],
    ['Green Capsicum', 'குடைமிளகாய்', '250 g', 28, 35],
    ['Fresh Beetroot', 'பீட்ரூட்', '500 g', 30, 38],
    ['Green Cucumber (Vellarikkai)', 'வெள்ளரிக்காய்', '500 g', 24, 30],
    ['Yellow Pumpkin (Parangikkai)', 'பூசணிக்காய்', '500 g', 26, 32],
    ['Ash Gourd (Vellai Poosani)', 'வெள்ளை பூசணி', '500 g', 24, 30],
    ['Fresh Spinach (Palak Keerai)', 'பாலக்கீரை', '1 Bunch', 20, 25],
    ['Sirukeerai Fresh Greens', 'சிறுகீரை', '1 Bunch', 18, 24],
    ['Fresh Coriander Leaves', 'கொத்தமல்லி தழை', '1 Bunch', 14, 18],
    ['Fresh Mint Leaves (Pudina)', 'புதினா தழை', '1 Bunch', 14, 18],
    ['Fresh Curry Leaves', 'கறிவேப்பிலை', '1 Bunch', 10, 14],
    ['Hill Garlic (Malaipoondu)', 'மலைப் பூண்டு', '250 g', 78, 92],
    ['Country Garlic', 'நாட்டு பூண்டு', '250 g', 64, 76],
    ['Fresh Ginger (Inji)', 'இஞ்சி', '250 g', 38, 46],
    ['White Radish (Mullangi)', 'முள்ளங்கி', '500 g', 26, 32],
    ['Bitter Gourd (Pavakkai)', 'பாகற்காய்', '500 g', 36, 44],
    ['Bottle Gourd (Suraikkai)', 'சுரைக்காய்', '1 pc', 32, 40],
  ];

  const fruits: TupleSpec[] = [
    ['Shimla Red Apple', 'சிம்லா ஆப்பிள்', '500 g (3-4 pcs)', 115, 135, true],
    ['Washington Crisp Apple', 'வாஷிங்டன் ஆப்பிள்', '1 kg', 238, 275],
    ['Yelakki Small Banana', 'ஏலக்கி வாழைப்பழம்', '500 g', 48, 58, true],
    ['Poovan Banana Bunch', 'பூவன் வாழைப்பழம்', '6 pcs', 38, 46],
    ['Red Banana (Sevvazhai)', 'செவ்வாழைப்பழம்', '500 g', 58, 68],
    ['Nagpur Sweet Orange', 'ஆரஞ்சு பழம்', '500 g', 62, 74],
    ['Green Seedless Grapes', 'பச்சை திராட்சை', '500 g', 72, 86],
    ['Black Paneer Grapes', 'பன்னீர் திராட்சை', '500 g', 78, 92],
    ['Salem Malgova Mango', 'சேலம் மல்கோவா மாம்பழம்', '1 kg', 148, 175, true],
    ['Banganapalli Sweet Mango', 'பங்கனப்பள்ளி மாம்பழம்', '1 kg', 118, 140],
    ['Kiran Sweet Watermelon', 'தர்பூசணி', '1 pc (~2.5 kg)', 78, 95],
    ['Ripe Red Papaya', 'பப்பாளி பழம்', '1 pc (~1 kg)', 54, 65],
    ['Ruby Pomegranate (Mathulai)', 'மாதுளை பழம்', '500 g', 112, 130],
    ['Honey Sweet Pineapple', 'அன்னாசி பழம்', '1 pc', 74, 88],
    ['Farm Fresh Guava (Koyya)', 'கொய்யா பழம்', '500 g', 44, 54],
    ['Sweet Sapota (Chikoo)', 'சப்போட்டா பழம்', '500 g', 48, 58],
    ['Fresh Juicy Lemon', 'எலுமிச்சை பழம்', '6 pcs', 26, 32],
    ['Sweet Lime (Sathukudi)', 'சாத்துக்குடி', '500 g', 54, 64],
    ['Pink Dragon Fruit', 'டிராகன் பழம்', '1 pc (~350g)', 96, 115],
    ['Tender Coconut (Elaneer)', 'இளநீர்', '1 pc', 48, 55],
  ];

  const food: TupleSpec[] = [
    ['Salem Chicken Biriyani (Seeraga Samba)', 'சிக்கன் பிரியாணி', '1 Full Plate', 175, 199, true],
    ['Bucket Chicken Biriyani (Serves 3)', 'பக்கெட் சிக்கன் பிரியாணி', 'Family Pack', 485, 549],
    ['Mutton Dum Biriyani', 'மட்டன் பிரியாணி', '1 Full Plate', 265, 299, true],
    ['Special Veg Dum Biriyani', 'வெஜ் பிரியாணி', '1 Full Plate', 120, 140],
    ['Egg Biriyani (2 Boiled Eggs)', 'முட்டை பிரியாணி', '1 Full Plate', 135, 155],
    ['Chicken Fried Rice (Street Style)', 'சிக்கன் ஃப்ரைடு ரைஸ்', '1 Plate', 145, 165],
    ['Veg Schezwan Fried Rice', 'வெஜ் ஃப்ரைடு ரைஸ்', '1 Plate', 115, 135],
    ['Egg Fried Rice', 'முட்டை ஃப்ரைடு ரைஸ்', '1 Plate', 125, 145],
    ['Chicken Hakka Noodles', 'சிக்கன் நூடுல்ஸ்', '1 Plate', 145, 165],
    ['Veg Street Noodles', 'வெஜ் நூடுல்ஸ்', '1 Plate', 110, 128],
    ['Flaky Madurai Parotta (2 pcs) + Salna', 'பரோட்டா & சால்னா', '2 pcs', 55, 65, true],
    ['Egg Kothu Parotta', 'முட்டை கொத்து பரோட்டா', '1 Plate', 125, 145],
    ['Chicken Kothu Parotta', 'சிக்கன் கொத்து பரோட்டா', '1 Plate', 155, 175],
    ['Crispy Roast Dosa + Sambar Chutney', 'ரோஸ்ட் தோசை', '1 pc', 58, 68],
    ['Ghee Podi Masala Dosa', 'நெய் பொடி மசாலா தோசை', '1 pc', 88, 102],
    ['Soft Mallipoo Idli (4 pcs)', 'மல்லிப்பூ இட்லி', '4 pcs', 48, 56],
    ['Ghee Ven Pongal + Vada', 'நெய் வெண்பொங்கல் & வடை', '1 Plate', 68, 78],
    ['Poori Masala Set (3 pcs)', 'பூரி மசாலா', '3 pcs', 62, 72],
    ['Soft Wheat Chapati (3 pcs) + Kurma', 'சப்பாத்தி & குருமா', '3 pcs', 65, 75],
    ['Full Tamil Nadu Veg Meals', 'முழு சைவ சாப்பாடு', '1 Full Meal', 115, 130],
    ['Spicy Chicken 65 (Boneless)', 'சிக்கன் 65', '200 g', 155, 178],
    ['Chettinad Chicken Curry', 'செட்டிநாடு சிக்கன் கிரேவி', '300 ml', 175, 199],
    ['Vanjaram Tawa Fish Fry', 'வஞ்சிரம் மீன் வறுவல்', '1 Large Slice', 185, 215],
    ['Crispy Veg Cheese Burger', 'வெஜ் சீஸ் பர்கர்', '1 pc', 95, 115],
    ['Crispy Chicken Burger', 'சிக்கன் பர்கர்', '1 pc', 125, 145],
    ['Margherita Cheese Pizza (8")', 'சீஸ் பீட்சா', 'Medium 8"', 185, 220],
    ['Tandoori Paneer Pizza (8")', 'பன்னீர் பீட்சா', 'Medium 8"', 225, 260],
    ['Grilled Veg Cheese Sandwich', 'வெஜ் சாண்ட்விச்', '1 Plate', 82, 96],
    ['Classic Chicken Shawarma Roll', 'சிக்கன் ஷவர்மா', '1 Roll', 110, 128],
    ['Special Plate Shawarma', 'ஸ்பெஷல் பிளேட் ஷவர்மா', '1 Plate', 155, 178],
  ];

  const bakery: TupleSpec[] = [
    ['Fresh White Sandwich Bread', 'வெள்ளை பிரெட்', '400 g', 42, 48],
    ['Soft Sweet Milk Bread', 'மில்க் பிரெட்', '400 g', 48, 55, true],
    ['100% Whole Wheat Brown Bread', 'கோதுமை பிரெட்', '400 g', 54, 62],
    ['Sweet Bakery Butter Bun (4 pcs)', 'வெண்ணெய் பன்', '4 pcs', 38, 45],
    ['Cream Jam Bun (2 pcs)', 'கிரீம் பன்', '2 pcs', 34, 40],
    ['Rich Chocolate Truffle Cake', 'சாக்லேட் கேக்', '500 g', 420, 480, true],
    ['Chocolate Pastry Slice', 'சாக்லேட் பேஸ்ட்ரி', '1 Piece', 58, 68],
    ['Classic Black Forest Cake', 'பிளாக் பாரஸ்ட் கேக்', '500 g', 395, 450],
    ['Black Forest Pastry Slice', 'பிளாக் பாரஸ்ட் பேஸ்ட்ரி', '1 Piece', 55, 65],
    ['Vanilla Choco Cup Cakes (4 pcs)', 'கப் கேக்', '4 pcs', 64, 75],
    ['Fresh Bakery Salt Cookies', 'பேக்கரி உப்பு பிஸ்கட்', '250 g', 78, 92],
    ['Almond Butter Cookies', 'பாதாம் குக்கீஸ்', '250 g', 110, 128],
    ['Sprinkled Chocolate Donut', 'சாக்லேட் டோனட்', '1 pc', 42, 50],
    ['Vanilla Cream Roll (2 pcs)', 'கிரீம் ரோல்', '2 pcs', 36, 42],
    ['Flaky Mushroom Puff (2 pcs)', 'காளான் பஃப்ஸ்', '2 pcs', 48, 56],
    ['Crisp Bakery Rusk Toast', 'பேக்கரி ரஸ்க்', '300 g', 54, 64],
  ];

  const dairy: TupleSpec[] = [
    ['Aavin Toned Fresh Milk (Blue)', 'ஆவின் பால் (நீலம்)', '500 ml', 24, 24, true],
    ['Full Cream Gold Milk (Orange)', 'முழு கொழுப்பு பால்', '500 ml', 32, 32],
    ['Fresh Farm Cow Milk', 'பண்ணை பசு பால்', '1 L', 62, 68],
    ['Thick Set Fresh Curd Pouch', 'தயிர்', '500 g', 38, 42, true],
    ['Pot Set Malai Curd Cup', 'மண் பானை தயிர்', '400 g', 48, 55],
    ['Salted Table Butter', 'வெண்ணெய்', '100 g', 58, 62],
    ['Salted Table Butter Family Pack', 'வெண்ணெய்', '500 g', 278, 295],
    ['Processed Cheese Slices (10 pcs)', 'சீஸ் ஸ்லைஸ்', '200 g', 138, 155],
    ['Mozzarella Pizza Cheese', 'மொசரெல்லா சீஸ்', '200 g', 148, 168],
    ['Fresh Malai Paneer Cubes', 'பிரெஷ் பன்னீர்', '200 g', 96, 112, true],
    ['Agmark Pure Cow Ghee', 'அக்மார்க் பசு நெய்', '500 ml', 355, 395],
    ['Spiced Salted Buttermilk', 'மசாலா மோர்', '200 ml', 15, 18],
    ['Sweet Punjabi Lassi', 'இனிப்பு லஸ்ஸி', '200 ml', 28, 32],
    ['Mango Lassi Chilled', 'மாம்பழ லஸ்ஸி', '200 ml', 32, 36],
    ['Chilled Saffron Badam Milk', 'குங்குமப்பூ பாதாம் பால்', '200 ml', 38, 45],
    ['Rose Milk Chilled Bottle', 'ரோஸ் மில்க்', '200 ml', 30, 35],
  ];

  const coolDrinks: TupleSpec[] = [
    ['Packaged Drinking Water', 'குடிநீர் பாட்டில்', '1 L', 20, 20],
    ['Packaged Drinking Water Case', 'குடிநீர் பாட்டில் (6 pcs)', '6 x 1 L', 110, 120],
    ['Coca-Cola Chilled Bottle', 'கோகோ கோலா', '750 ml', 42, 45],
    ['Coca-Cola Party Pack', 'கோகோ கோலா', '2.25 L', 95, 100],
    ['Pepsi Chilled Bottle', 'பெப்சி', '750 ml', 42, 45],
    ['Pepsi Party Bottle', 'பெப்சி', '2.25 L', 95, 100],
    ['Sprite Lemon-Lime Bottle', 'ஸ்பிரைட்', '750 ml', 42, 45],
    ['Sprite Party Pack', 'ஸ்பிரைட்', '2.25 L', 95, 100],
    ['Fanta Orange Fizzy Drink', 'ஃபான்டா', '750 ml', 42, 45],
    ['Maaza Mango Fruit Drink', 'மாம்பழ ஜூஸ்', '600 ml', 40, 42, true],
    ['Alphonso Mango Juice Tetra', 'அல்போன்சா மாம்பழ ஜூஸ்', '1 L', 112, 125],
    ['Fresh Orange Juice Tetra', 'ஆரஞ்சு ஜூஸ்', '1 L', 118, 130],
    ['Mixed Fruit Juice Tetra', 'மிக்ஸ்ட் ஃப்ரூட் ஜூஸ்', '1 L', 115, 130],
    ['Guava Fruit Nectar', 'கொய்யா ஜூஸ்', '1 L', 108, 120],
    ['Chilled Badam Drink Tin', 'பாதாம் பானம்', '180 ml', 35, 40],
    ['Bovonto Grape Soda (TN Special)', 'போவான்டோ', '600 ml', 38, 40],
    ['Nannari Sarbath Concentrate', 'நன்னாரி சர்பத்', '500 ml', 135, 155],
  ];

  const sweets: TupleSpec[] = [
    ['Motichoor Ghee Laddu', 'லட்டு', '250 g', 118, 135, true],
    ['Special Boondi Laddu Box', 'ஸ்பெஷல் லட்டு', '500 g', 225, 260],
    ['Crispy Juicy Jangiri', 'ஜாங்கிரி', '250 g', 112, 130],
    ['Ghee Soft Mysore Pak', 'நெய் மைசூர் பாக்', '250 g', 148, 170, true],
    ['Classic Mysore Pak', 'மைசூர் பாக்', '500 g', 255, 290],
    ['Warm Gulab Jamun (6 pcs)', 'குலாப் ஜாமுன்', '250 g', 108, 125],
    ['Spongy White Rasgulla', 'ரசகுல்லா', '250 g', 112, 128],
    ['Tirunelveli Wheat Halwa', 'திருநெல்வேலி அல்வா', '250 g', 138, 158],
    ['Carrot Milk Halwa', 'கேரட் அல்வா', '250 g', 128, 148],
    ['Pure Silver Kaju Katli', 'காஜு கத்லி', '250 g', 265, 298],
    ['Crispy Saffron Jalebi', 'ஜிலேபி', '250 g', 98, 115],
    ['Milk Peda (Palkova)', 'பால்கோவா', '250 g', 135, 155],
    ['Kovilpatti Kadalai Mittai', 'கடலை மிட்டாய்', '250 g', 68, 78],
    ['Badam Burfi Box', 'பாதாம் பர்பி', '250 g', 220, 250],
  ];

  const iceCream: TupleSpec[] = [
    ['Creamy Vanilla Cup', 'வெண்ணிலா ஐஸ்கிரீம்', '100 ml', 28, 32],
    ['Belgian Chocolate Cup', 'சாக்லேட் ஐஸ்கிரீம்', '100 ml', 38, 42],
    ['Fresh Strawberry Scoop Cup', 'ஸ்ட்ராபெர்ரி ஐஸ்கிரீம்', '100 ml', 32, 36],
    ['Crunchy Butterscotch Cone', 'பட்டர்ஸ்காட்ச் கோன்', '110 ml', 45, 50, true],
    ['Alphonso Mango Dolly Stick', 'மாம்பழ ஐஸ்கிரீம்', '65 ml', 30, 35],
    ['Malai Pista Matka Kulfi', 'மலாய் குல்பி', '80 ml', 52, 60],
    ['Kesar Badam Kulfi Stick', 'குங்குமப்பூ குல்பி', '60 ml', 35, 40],
    ['Vanilla Family Tub Pack', 'வெண்ணிலா ஃபேமிலி பேக்', '700 ml', 165, 190],
    ['Chocolate Overload Family Tub', 'சாக்லேட் ஃபேமிலி பேக்', '700 ml', 215, 245],
    ['Butterscotch Party Tub Pack', 'பட்டர்ஸ்காட்ச் ஃபேமிலி பேக்', '1 L', 238, 275],
    ['Mango Alphonso Family Tub', 'மாம்பழ ஃபேமிலி பேக்', '700 ml', 198, 225],
    ['Choco Bar Classic Stick', 'சோக்கோ பார்', '65 ml', 25, 30],
  ];

  const meatSeafood: TupleSpec[] = [
    ['Fresh Broiler Chicken (Curry Cut, Skinless)', 'சிக்கன் கறி வெட்டு', '500 g', 138, 158, true],
    ['Fresh Broiler Chicken (Curry Cut)', 'சிக்கன் 1 கிலோ', '1 kg', 268, 305],
    ['Chicken Breast Boneless', 'போன்லெஸ் சிக்கன்', '500 g', 185, 210],
    ['Country Chicken (Nattu Kozhi)', 'நாட்டுக்கோழி', '500 g', 235, 265],
    ['Fresh Tender Mutton (Curry Cut)', 'ஆட்டு இறைச்சி (மட்டன்)', '500 g', 445, 485, true],
    ['Fresh Mutton Boneless', 'போன்லெஸ் மட்டன்', '500 g', 525, 570],
    ['Mettur Dam Fresh Rohu Fish', 'மேட்டூர் ரோகு மீன்', '500 g', 148, 170],
    ['Seer Fish (Vanjaram) Steaks', 'வஞ்சிரம் மீன்', '500 g', 420, 465],
    ['Fresh Indian Mackerel (Ayala)', 'அயிலை மீன்', '500 g', 165, 190],
    ['Cleaned Sea Prawns (Medium)', 'சுத்தம் செய்த இறால்', '250 g', 195, 225],
    ['Tiger Prawns Deveined', 'பெரிய இறால்', '500 g', 410, 460],
    ['Farm Fresh White Eggs (6 pcs)', 'வெள்ளை முட்டை (6)', '6 pcs', 42, 48],
    ['Farm Fresh White Eggs (12 pcs)', 'வெள்ளை முட்டை (12)', '12 pcs', 82, 94],
    ['Country Hen Eggs (Nattu Kozhi Muttai)', 'நாட்டுக்கோழி முட்டை', '6 pcs', 78, 90],
  ];

  const household: TupleSpec[] = [
    ['Sandalwood Bath Soap (4 Pack)', 'சந்தன குளியல் சோப்பு', '4 x 100 g', 148, 168],
    ['Neem & Turmeric Bath Soap', 'வேப்பிலை குளியல் சோப்பு', '4 x 100 g', 124, 142],
    ['Liquid Laundry Detergent', 'துணி துவைக்கும் திரவம்', '1 L', 198, 225],
    ['Front/Top Load Washing Powder', 'சலவைத் தூள்', '1 kg', 142, 165, true],
    ['Economy Washing Powder', 'சலவைத் தூள் குடும்ப பேக்', '2 kg', 265, 305],
    ['Detergent Bar Soap (4 Pack)', 'துணி சோப்பு', '4 x 200 g', 96, 110],
    ['Lemon Dishwash Liquid Gel', 'பாத்திரம் கழுவும் திரவம்', '500 ml', 108, 125],
    ['Dishwash Scrubber Bar', 'பாத்திரம் தேய்க்கும் சோப்பு', '3 x 200 g', 68, 78],
    ['Pine Citrus Floor Cleaner', 'தரை சுத்தப்படுத்தி', '1 L', 168, 195],
    ['Floral Disinfectant Floor Cleaner', 'தரை கிருமிநாசினி', '2 L', 310, 360],
    ['Power Plus Toilet Cleaner', 'கழிப்பறை சுத்தப்படுத்தி', '500 ml', 98, 112],
    ['Power Plus Toilet Cleaner Twin', 'கழிப்பறை சுத்தப்படுத்தி', '1 L', 185, 210],
    ['White Pine Phenyl', 'வெள்ளை பினாயில்', '1 L', 78, 92],
    ['Black Disinfectant Phenyl', 'கருப்பு பினாயில்', '1 L', 68, 80],
    ['Soft Facial Tissue Box (100 Pulls)', 'டிஷ்யூ பேப்பர்', '100 Pulls', 65, 78],
    ['Kitchen Paper Towel Roll', 'கிச்சன் டிஷ்யூ ரோல்', '2 Rolls', 112, 130],
    ['Medium Biodegradable Garbage Bags', 'குப்பை பைகள் (நடுத்தரம்)', '30 Bags', 74, 88],
    ['Large Heavy-Duty Garbage Bags', 'குப்பை பைகள் (பெரியது)', '15 Bags', 88, 105],
    ['Steel Wool Scrubber (3 Pack)', 'ஸ்டீல் ஸ்க்ரப்பர்', '3 pcs', 42, 50],
    ['Mosquito Liquid Vaporizer Refill', 'கொசு விரட்டி ரீபில்', '45 ml', 82, 92],
  ];

  const personalCare: TupleSpec[] = [
    ['Anti-Dandruff Herbal Shampoo', 'பொடுகு நீக்கும் ஷாம்பு', '180 ml', 158, 185],
    ['Silk & Shine Smooth Shampoo', 'பட்டு ஷாம்பு', '340 ml', 265, 310],
    ['Keratin Nourishing Hair Conditioner', 'ஹேர் கண்டிஷனர்', '180 ml', 175, 205],
    ['Herbal Clove & Mint Toothpaste', 'மூலிகை பற்பசை', '200 g', 112, 128, true],
    ['Strong Teeth Cavity Toothpaste', 'பற்பசை', '150 g', 86, 98],
    ['Soft Charcoal Bristle Toothbrush', 'டூத் பிரஷ்', '2 Pack', 72, 85],
    ['Kids Soft Toothbrush', 'குழந்தைகள் டூத் பிரஷ்', '1 pc', 38, 45],
    ['Neem Purifying Face Wash', 'வேப்பிலை ஃபேஸ் வாஷ்', '100 ml', 142, 165],
    ['Vitamin C Brightening Face Wash', 'வைட்டமின் சி ஃபேஸ் வாஷ்', '100 ml', 165, 195],
    ['Pure Coconut Hair Oil', 'தேங்காய் தலை எண்ணெய்', '300 ml', 132, 150],
    ['Almond Drops Non-Sticky Hair Oil', 'பாதாம் தலை எண்ணெய்', '200 ml', 148, 168],
    ['Cocoa Butter Deep Body Lotion', 'பாடி லோஷன்', '200 ml', 185, 215],
    ['Aloe Vera Light Body Lotion', 'கற்றாழை பாடி லோஷன்', '200 ml', 168, 195],
    ['Fresh Cool Body Deodorant Spray', 'பாடி டியோடரண்ட்', '150 ml', 195, 225],
    ['Gentle Roll-On Deodorant', 'ரோல் ஆன் டியோடரண்ட்', '50 ml', 155, 180],
    ['Talcum Cooling Powder', 'பவுடர்', '150 g', 115, 132],
    ['Hand Wash Liquid Pump (Dettol/Neem)', 'கை கழுவும் திரவம்', '200 ml', 98, 112],
  ];

  const stationery: TupleSpec[] = [
    ['Long Size Ruled Notebook (172 Pages)', 'நீள நோட்டுப்புத்தகம்', '1 pc', 52, 60],
    ['King Size Unruled Notebook (Pack of 3)', 'நோட்டுப்புத்தகம் (3)', '3 pcs', 128, 148],
    ['Four-Line Handwriting Notebook', 'நான்கு வரி நோட்டு', '2 pcs', 56, 65],
    ['Smooth Blue Ballpoint Pens (Pack of 5)', 'நீல பால்பாயிண்ட் பேனா', '5 pcs', 45, 50],
    ['Waterproof Gel Pens (Blue & Black)', 'ஜெல் பேனா', '3 pcs', 42, 48],
    ['Extra Dark HB Pencils (Box of 10)', 'பென்சில் பெட்டி', '10 pcs', 55, 65],
    ['Dust-Free Soft Erasers (Pack of 5)', 'அழிப்பான் (எரேசர்)', '5 pcs', 25, 30],
    ['30 cm Transparent Plastic Scale', '30 செ.மீ அளவுகோல்', '1 pc', 18, 22],
    ['15 cm Geometry Scale & Sharpener Set', 'அளவுகோல் & ஷார்ப்பனர்', '1 Set', 28, 35],
    ['Geometry Compass Box (School)', 'ஜியோமெட்ரி பாக்ஸ்', '1 Box', 115, 135],
    ['12 Shades Wax Crayons Pack', 'வண்ண கிரேயான்ஸ்', '12 Shades', 48, 55],
    ['Sketch Pens Colour Set (12 Shades)', 'ஸ்கெட்ச் பேனா செட்', '12 Shades', 62, 72],
    ['A4 Copier Printing Paper (100 Sheets)', 'ஏ4 பேப்பர்', '100 Sheets', 92, 110],
    ['Office Stick File Folder (Pack of 5)', 'அலுவலக ஃபைல்', '5 pcs', 75, 90],
    ['Whiteboard Marker & Duster Set', 'மார்க்கர் செட்', '1 Set', 85, 98],
    ['Fevicol Glue Stick & Adhesive Tape', 'பசை & டேப் செட்', '1 Set', 58, 68],
    ['Sticky Notes Cube (Multi-Color)', 'ஸ்டிக்கி நோட்ஸ்', '1 Pad', 48, 58],
    ['Mini Office Stapler with Pins', 'ஸ்டேப்லர்', '1 Set', 88, 105],
  ];

  return [
    ...buildCategoryProducts('grocery', grocery),
    ...buildCategoryProducts('snacks', snacks),
    ...buildCategoryProducts('vegetables', vegetables),
    ...buildCategoryProducts('fruits', fruits),
    ...buildCategoryProducts('food', food),
    ...buildCategoryProducts('bakery', bakery),
    ...buildCategoryProducts('dairy', dairy),
    ...buildCategoryProducts('cool-drinks', coolDrinks),
    ...buildCategoryProducts('sweets', sweets),
    ...buildCategoryProducts('ice-cream', iceCream),
    ...buildCategoryProducts('meat-seafood', meatSeafood),
    ...buildCategoryProducts('household', household),
    ...buildCategoryProducts('personal-care', personalCare),
    ...buildCategoryProducts('stationery', stationery),
  ];
}

export function seedCatalogIfNeeded(): void {
  const locCount = (db.prepare('SELECT COUNT(*) as c FROM locations').get() as { c: number }).c;
  if (locCount === 0) {
    const insertLoc = db.prepare(`
      INSERT INTO locations (slug, name_en, name_ta, pincode, delivery_charge, free_delivery_above, estimated_minutes, is_active, icon_key, description_en, description_ta)
      VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?)
    `);
    const tx = db.transaction(() => {
      for (const loc of LOCATIONS) {
        insertLoc.run(
          loc.slug,
          loc.name_en,
          loc.name_ta,
          loc.pincode,
          loc.delivery_charge,
          loc.free_delivery_above,
          loc.estimated_minutes,
          loc.icon_key,
          loc.description_en,
          loc.description_ta
        );
      }
    });
    tx();
  }

  const catCount = (db.prepare('SELECT COUNT(*) as c FROM categories').get() as { c: number }).c;
  if (catCount === 0) {
    const insertCat = db.prepare(`
      INSERT INTO categories (slug, name_en, name_ta, icon_key, image_url, sort_order, is_active)
      VALUES (?, ?, ?, ?, ?, ?, 1)
    `);
    const tx = db.transaction(() => {
      for (const cat of CATEGORIES) {
        insertCat.run(cat.slug, cat.name_en, cat.name_ta, cat.icon_key, cat.image_url, cat.sort_order);
      }
    });
    tx();
  }

  const prodCount = (db.prepare('SELECT COUNT(*) as c FROM products').get() as { c: number }).c;
  if (prodCount === 0) {
    const catRows = db.prepare('SELECT id, slug, image_url FROM categories').all() as Array<{
      id: number;
      slug: string;
      image_url: string;
    }>;
    const locRows = db.prepare('SELECT id FROM locations').all() as Array<{ id: number }>;
    const allLocationIdsJson = JSON.stringify(locRows.map((l) => l.id));

    const catMap = new Map(catRows.map((c) => [c.slug, c]));
    const products = getAllSeedProducts();

    const insertProd = db.prepare(`
      INSERT INTO products (
        category_id, name_en, name_ta, description_en, description_ta,
        unit, price, mrp, discount_percent, stock, is_available, is_featured,
        is_demo_price, image_url, available_locations_json
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, 1, ?, ?)
    `);

    const tx = db.transaction(() => {
      products.forEach((p, idx) => {
        const cat = catMap.get(p.categorySlug);
        if (!cat) return;
        const discount = p.mrp > p.price ? Math.round(((p.mrp - p.price) / p.mrp) * 100) : 0;
        const stock = p.stock ?? (20 + (idx % 35));
        insertProd.run(
          cat.id,
          p.name_en,
          p.name_ta,
          p.description_en || `Fresh ${p.name_en} (${p.unit}) — Demo price listed until verified with local Edappadi partner shops.`,
          `தரமான ${p.name_ta} (${p.unit}) — உள்ளூர் கடை விலை சரிபார்ப்பு வரை மாதிரி விலை.`,
          p.unit,
          p.price,
          p.mrp,
          discount,
          stock,
          p.featured ? 1 : 0,
          cat.image_url,
          allLocationIdsJson
        );
      });
    });
    tx();
    console.log(`[EDAPPADI EXPRESS] Seeded ${products.length} products across ${catRows.length} categories and ${locRows.length} towns.`);
  }
}

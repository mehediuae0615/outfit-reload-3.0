/* Outfit Reload 3.0 shared storefront language switcher (English / বাংলা). */
(function(){
  'use strict';
  const KEY='or_language';
  const BN={
    'New Arrival':'নতুন কালেকশন','New Arrivals':'নতুন কালেকশন','Shop All':'সব পণ্য','Sale':'অফার','Reviews':'রিভিউ','Shop Categories':'ক্যাটাগরি','My Orders':'আমার অর্ডার','Track order':'অর্ডার ট্র্যাক','Track Order':'অর্ডার ট্র্যাক','Contact':'যোগাযোগ','Contact Us':'যোগাযোগ','ACCOUNT':'অ্যাকাউন্ট','BAG':'ব্যাগ','Home':'হোম','About Us':'আমাদের সম্পর্কে','Our Story':'আমাদের গল্প','Collections':'কালেকশন','SHOP COLLECTION':'কালেকশন দেখুন','← Back to store':'← দোকানে ফিরে যান','← Continue shopping':'← কেনাকাটা চালিয়ে যান',
    'GRAND OPENING SPECIAL · UP TO 50% OFF':'গ্র্যান্ড ওপেনিং অফার · সর্বোচ্চ ৫০% ছাড়','FIND YOUR STYLE':'নিজের পছন্দ খুঁজুন','Shop by category':'ক্যাটাগরি অনুযায়ী কিনুন','SHOE':'জুতা','WATCH':'ঘড়ি','SWEEPSHIRT':'সোয়েটশার্ট','T-SHIRT':'টি-শার্ট','SHIRT':'শার্ট','PANT':'প্যান্ট','LIMITED TIME · DON\'T MISS OUT':'সীমিত সময়ের অফার · মিস করবেন না','Flash sale':'ফ্ল্যাশ সেল','Special prices on selected styles while the offer lasts.':'অফার চলাকালীন নির্বাচিত পণ্যে বিশেষ দাম।','SHOP ALL ':'সব পণ্য দেখুন ','JUST LANDED · THE LATEST EDIT':'নতুন এসেছে · সর্বশেষ কালেকশন','New arrivals':'নতুন পণ্য','Fresh picks to upgrade your everyday style.':'প্রতিদিনের স্টাইলের জন্য নতুন পছন্দ।','VIEW ALL ':'সব দেখুন ','CUSTOMER FAVOURITES':'ক্রেতাদের পছন্দ','Best sellers':'সর্বাধিক বিক্রিত','Popular picks customers keep coming back for.':'ক্রেতাদের বারবার পছন্দের পণ্য।','HANDPICKED FOR YOU':'আপনার জন্য বাছাই করা','Featured collection':'বিশেষ কালেকশন','A closer look at our selected styles.':'আমাদের বাছাই করা স্টাইলগুলো দেখুন।','REAL WORDS · REAL STYLE':'বাস্তব মতামত · নিজস্ব স্টাইল','Customer reviews':'ক্রেতাদের রিভিউ','Loading customer reviews…':'ক্রেতাদের রিভিউ লোড হচ্ছে…','STAY IN THE LOOP':'আপডেট পেতে যুক্ত থাকুন','Good style, delivered.':'স্টাইল এখন আপনার দোরগোড়ায়।','New collections and selected offers, straight to your inbox.':'নতুন কালেকশন ও বিশেষ অফারের খবর সরাসরি আপনার ইমেইলে।','SUBSCRIBE ':'সাবস্ক্রাইব করুন ',
    'Shopping bag':'শপিং ব্যাগ','Your selection':'আপনার পছন্দ','YOUR SELECTION':'আপনার পছন্দ','Subtotal':'সাবটোটাল','Selected subtotal':'নির্বাচিত পণ্যের মোট','Delivery charge will be confirmed at checkout.':'চেকআউটে ডেলিভারি চার্জ নিশ্চিত হবে।','Your bag is empty':'আপনার ব্যাগ খালি','YOUR BAG IS EMPTY':'আপনার ব্যাগ খালি','Discover something you love.':'আপনার পছন্দের পণ্য খুঁজে নিন।','CHECKOUT · COMING SOON':'চেকআউট · শিগগিরই','SECURE ORDER':'নিরাপদ অর্ডার','A better checkout experience.':'আরও সহজ চেকআউট অভিজ্ঞতা।','A few simple steps and your order will be on its way.':'কয়েকটি সহজ ধাপেই আপনার অর্ডার সম্পন্ন হবে।','CART':'কার্ট','SHIPPING':'ডেলিভারি','PAYMENT':'পেমেন্ট','Your cart':'আপনার কার্ট','Continue to shipping':'ডেলিভারিতে যান','CONTINUE TO SHIPPING ':'ডেলিভারিতে যান ','Shipping details':'ডেলিভারির তথ্য','Where should we deliver?':'কোথায় পণ্য পৌঁছে দেব?','Full name':'পুরো নাম','Phone number':'ফোন নম্বর','Email address':'ইমেইল ঠিকানা','Delivery area':'ডেলিভারি এলাকা','Inside Dhaka':'ঢাকার ভিতরে','Outside Dhaka':'ঢাকার বাইরে','Full delivery address':'সম্পূর্ণ ঠিকানা','Order note':'অর্ডার সংক্রান্ত নোট','Coupon code':'কুপন কোড','APPLY':'প্রয়োগ করুন','Sign in before ordering to earn Loyalty Points after delivery.':'ডেলিভারির পর লয়্যালটি পয়েন্ট পেতে অর্ডারের আগে সাইন ইন করুন।','Sign in / Create account ':'সাইন ইন / অ্যাকাউন্ট খুলুন ','Delivery':'ডেলিভারি চার্জ','Coupon discount':'কুপন ছাড়','Order total':'অর্ডারের মোট','CONTINUE TO PAYMENT ':'পেমেন্টে এগিয়ে যান ','Payment method':'পেমেন্ট পদ্ধতি','Choose how to pay':'কীভাবে পেমেন্ট করবেন নির্বাচন করুন','Cash on Delivery':'ক্যাশ অন ডেলিভারি','Pay the full order amount when your parcel arrives':'পণ্য হাতে পেয়ে সম্পূর্ণ মূল্য পরিশোধ করুন','AVAILABLE':'চালু আছে','bKash · Delivery charge':'বিকাশ · ডেলিভারি চার্জ','Pay only the delivery charge by bKash. Product amount remains Cash on Delivery.':'শুধু ডেলিভারি চার্জ বিকাশে দিন। পণ্যের মূল্য ক্যাশ অন ডেলিভারি।','DELIVERY PAYMENT':'ডেলিভারি পেমেন্ট','Pay delivery charge by bKash':'ডেলিভারি চার্জ বিকাশে দিন','Send the delivery charge to this personal bKash number:':'এই ব্যক্তিগত বিকাশ নম্বরে ডেলিভারি চার্জ পাঠান:','Loading…':'লোড হচ্ছে…','bKash sender number':'বিকাশ প্রেরকের নম্বর','Transaction ID (TrxID)':'ট্রানজ্যাকশন আইডি (TrxID)','ORDER REVIEW':'অর্ডার পর্যালোচনা','Order summary':'অর্ডারের সারাংশ','Total payable on delivery':'ডেলিভারির সময় পরিশোধযোগ্য','← BACK':'← ফিরে যান','PLACE ORDER · COD ':'অর্ডার নিশ্চিত করুন · COD ','Thank you for your order!':'আপনার অর্ডারের জন্য ধন্যবাদ!','Your order has been placed successfully. We’ll contact you if we need any details.':'আপনার অর্ডার সফলভাবে সম্পন্ন হয়েছে। প্রয়োজন হলে আমরা যোগাযোগ করব।','Your order is now in our system':'আপনার অর্ডার আমাদের সিস্টেমে যুক্ত হয়েছে','YOUR ORDER NUMBER':'আপনার অর্ডার নম্বর','Keep this number to track your order':'অর্ডার ট্র্যাক করতে নম্বরটি সংরক্ষণ করুন','PAYMENT METHOD':'পেমেন্ট পদ্ধতি','Want to check your order status? Use your order number and checkout phone number.':'অর্ডারের অবস্থা জানতে অর্ডার নম্বর ও চেকআউটে দেওয়া ফোন নম্বর ব্যবহার করুন।','TRACK MY ORDER ':'আমার অর্ডার ট্র্যাক করুন ','CONTINUE SHOPPING':'কেনাকাটা চালিয়ে যান','Track your order':'আপনার অর্ডার ট্র্যাক করুন','Enter your order number and the phone number used at checkout to see the latest update.':'সর্বশেষ আপডেট দেখতে অর্ডার নম্বর ও চেকআউটে দেওয়া ফোন নম্বর লিখুন।','Order number':'অর্ডার নম্বর','TRACK ORDER ':'অর্ডার ট্র্যাক করুন ',
    'Back to store':'দোকানে ফিরে যান','Checking your account…':'আপনার অ্যাকাউন্ট যাচাই হচ্ছে…','Please wait a moment.':'একটু অপেক্ষা করুন।','Welcome back.':'আবারও স্বাগতম।','Sign in to view your orders and manage your details.':'অর্ডার দেখতে ও তথ্য পরিচালনা করতে সাইন ইন করুন।','Sign in':'সাইন ইন','Create account':'অ্যাকাউন্ট খুলুন','Password':'পাসওয়ার্ড','SIGN IN ':'সাইন ইন ','Forgot password?':'পাসওয়ার্ড ভুলে গেছেন?','Confirm password':'পাসওয়ার্ড নিশ্চিত করুন','CREATE ACCOUNT ':'অ্যাকাউন্ট তৈরি করুন ','Choose a new password':'নতুন পাসওয়ার্ড দিন','New password':'নতুন পাসওয়ার্ড','Confirm new password':'নতুন পাসওয়ার্ড নিশ্চিত করুন','UPDATE PASSWORD ':'পাসওয়ার্ড আপডেট করুন ','Back to sign in':'সাইন ইন-এ ফিরে যান','Change photo':'ছবি পরিবর্তন','Welcome.':'স্বাগতম।','Logout':'লগআউট','Wishlist':'উইশলিস্ট','Coupons':'কুপন','Track Order':'অর্ডার ট্র্যাক','My Loyalty Points':'আমার লয়্যালটি পয়েন্ট','REFRESH ↻':'রিফ্রেশ ↻','AVAILABLE POINTS':'বর্তমান পয়েন্ট','PERSONAL DETAILS':'ব্যক্তিগত তথ্য','Edit your profile':'প্রোফাইল সম্পাদনা','Phone number':'ফোন নম্বর','Delivery address':'ডেলিভারি ঠিকানা','SAVE DETAILS':'তথ্য সংরক্ষণ করুন','My Wishlist':'আমার উইশলিস্ট','Loading your wishlist…':'উইশলিস্ট লোড হচ্ছে…','ORDER HISTORY':'অর্ডারের ইতিহাস','My latest orders':'আমার সাম্প্রতিক অর্ডার','VIEW / REFRESH ↻':'দেখুন / রিফ্রেশ ↻','Loading your orders…':'অর্ডার লোড হচ্ছে…','Home':'হোম','Cart':'কার্ট','Orders':'অর্ডার','Profile':'প্রোফাইল','My Orders':'আমার অর্ডার','Your latest 3 orders':'আপনার সর্বশেষ ৩টি অর্ডার','Your orders are saved privately on this device.':'আপনার অর্ডার এই ডিভাইসে ব্যক্তিগতভাবে সংরক্ষিত।','Loading your saved orders…':'সংরক্ষিত অর্ডার লোড হচ্ছে…','Missing an order?':'কোনো অর্ডার খুঁজে পাচ্ছেন না?','Track it here':'এখানে ট্র্যাক করুন','My Wishlist.':'আমার উইশলিস্ট।','The pieces you love, all in one place.':'আপনার পছন্দের সব পণ্য এক জায়গায়।','Checking your saved items…':'সংরক্ষিত পণ্য যাচাই হচ্ছে…','Wishlist is starting…':'উইশলিস্ট চালু হচ্ছে…',
    'Contact Us':'যোগাযোগ করুন','Questions about an order or product? Get in touch with the Outfit Reload 3.0 team.':'অর্ডার বা পণ্য সম্পর্কে প্রশ্ন আছে? Outfit Reload 3.0 টিমের সঙ্গে যোগাযোগ করুন।','CUSTOMER SUPPORT':'কাস্টমার সাপোর্ট','We\'re here to help.':'আমরা আপনাকে সহায়তা করতে প্রস্তুত।','Customer service phone':'কাস্টমার সার্ভিস ফোন','Service area: Bangladesh':'সেবার এলাকা: বাংলাদেশ','CALL CUSTOMER SERVICE':'কাস্টমার সার্ভিসে কল করুন','MESSAGE ON FACEBOOK':'ফেসবুকে মেসেজ দিন','When contacting us':'যোগাযোগের সময়','About Us':'আমাদের সম্পর্কে','THE STORY BEHIND THE BRAND':'ব্র্যান্ডের গল্প','More Than Just Fashion.':'শুধু ফ্যাশনের চেয়েও বেশি।','WHO WE ARE':'আমরা কারা','Our Philosophy.':'আমাদের দর্শন।','Quality First':'গুণগত মান সবার আগে','Everyday Style':'প্রতিদিনের স্টাইল','Customer Care':'ক্রেতার যত্ন','OUR MISSION':'আমাদের লক্ষ্য','Better Choices. Better Style.':'ভালো পছন্দ। সুন্দর স্টাইল।','OUR COMMITMENT':'আমাদের অঙ্গীকার','Find Your Everyday Style.':'প্রতিদিনের স্টাইল খুঁজে নিন।','EXPLORE COLLECTIONS ':'কালেকশন দেখুন ',
    'Sort:':'সাজান:','Featured':'বিশেষ পছন্দ','Price: Low to high':'দাম: কম থেকে বেশি','Price: High to low':'দাম: বেশি থেকে কম','Loading collection…':'কালেকশন লোড হচ্ছে…','Quality over quantity.':'পরিমাণ নয়, গুণগত মানই মুখ্য।','Thoughtfully selected essentials. Made for the modern man.':'আধুনিক পুরুষের জন্য যত্নসহকারে বাছাই করা প্রয়োজনীয় পণ্য।','Product not found':'পণ্য পাওয়া যায়নি','This product may be unavailable or the link may be incorrect.':'পণ্যটি পাওয়া যাচ্ছে না অথবা লিংকটি সঠিক নয়।','Continue shopping':'কেনাকাটা চালিয়ে যান','Size':'সাইজ','Colour':'রং','Qty':'পরিমাণ','ADD TO BAG ':'ব্যাগে যোগ করুন ','Select your size and colour.':'আপনার সাইজ ও রং নির্বাচন করুন।','Cash on Delivery · Delivery across Bangladesh · Secure checkout':'ক্যাশ অন ডেলিভারি · সারা বাংলাদেশে ডেলিভারি · নিরাপদ চেকআউট','Customer reviews':'ক্রেতাদের রিভিউ','Write a verified-purchase review':'কেনাকাটার যাচাইকৃত রিভিউ লিখুন','SUBMIT REVIEW':'রিভিউ জমা দিন','You may also like':'আপনার পছন্দ হতে পারে','Similar styles selected for you':'আপনার জন্য বাছাই করা অনুরূপ স্টাইল','Remove':'মুছে ফেলুন','One size':'এক সাইজ','Standard':'সাধারণ','In stock':'স্টকে আছে','Currently out of stock':'বর্তমানে স্টকে নেই','Please select size and colour first.':'প্রথমে সাইজ ও রং নির্বাচন করুন।','Your cart is empty. Add a product to continue shopping.':'আপনার কার্ট খালি। কেনাকাটা চালিয়ে যেতে পণ্য যোগ করুন.','Pending':'অপেক্ষমাণ','Confirmed':'নিশ্চিত','Processing':'প্রস্তুত করা হচ্ছে','Preparing':'প্রস্তুত করা হচ্ছে','Shipped':'পাঠানো হয়েছে','Delivered':'ডেলিভারি সম্পন্ন','Cancelled':'বাতিল','Inside Dhaka':'ঢাকার ভিতরে','Outside Dhaka':'ঢাকার বাইরে','CHECKING…':'যাচাই হচ্ছে…','CHECKOUT SELECTED':'নির্বাচিত পণ্যের চেকআউট','SELECT ITEMS TO CHECKOUT':'চেকআউটের জন্য পণ্য নির্বাচন করুন','REMOVE':'মুছে ফেলুন','ORDER':'অর্ডার','STATUS UNAVAILABLE':'স্ট্যাটাস পাওয়া যাচ্ছে না','Could not refresh · try again':'আপডেট করা যায়নি · আবার চেষ্টা করুন','Your wishlist is empty.':'আপনার উইশলিস্ট খালি।','Your bag is empty':'আপনার ব্যাগ খালি','Please wait a moment.':'একটু অপেক্ষা করুন।'
  };
  Object.assign(BN,{'Search products':'পণ্য খুঁজুন','Search collection':'কালেকশন খুঁজুন','Search':'খুঁজুন','Filters':'ফিল্টার','Filter products':'পণ্য ফিল্টার','Category':'ক্যাটাগরি','All categories':'সব ক্যাটাগরি','All sizes':'সব সাইজ','All colours':'সব রং','Minimum price (৳)':'সর্বনিম্ন দাম (৳)','Maximum price (৳)':'সর্বোচ্চ দাম (৳)','In stock only':'শুধু স্টকে আছে','Show results':'ফলাফল দেখুন','Reset all':'সব রিসেট','Recently viewed':'সম্প্রতি দেখা পণ্য','Clear history':'ইতিহাস মুছুন','Available sizes':'উপলব্ধ সাইজ','Size guide':'সাইজ গাইড','Choose options':'অপশন বেছে নিন','Buy now':'এখনই কিনুন','Add to bag':'ব্যাগে যোগ করুন','Get store notifications':'স্টোরের নোটিফিকেশন পান'});
  Object.assign(BN,{
  "Checkout": "চেকআউট",
  "Secure checkout": "নিরাপদ চেকআউট",
  "Checkout progress": "চেকআউটের ধাপ",
  "Payment": "পেমেন্ট",
  "Select the items you want to order.": "যে পণ্যগুলো অর্ডার করতে চান, সেগুলো নির্বাচন করুন।",
  "Delivery details": "ডেলিভারির তথ্য",
  "Contact information": "যোগাযোগের তথ্য",
  "(optional)": "(ঐচ্ছিক)",
  "Optional": "ঐচ্ছিক",
  "Optional instructions": "অতিরিক্ত নির্দেশনা (ঐচ্ছিক)",
  "Continue to delivery": "ডেলিভারির তথ্যে এগিয়ে যান",
  "Continue to payment": "পেমেন্টে এগিয়ে যান",
  "← Back": "← ফিরে যান",
  "Payment & review": "পেমেন্ট ও অর্ডার যাচাই",
  "Country": "দেশ",
  "Bangladesh": "বাংলাদেশ",
  "Division": "বিভাগ",
  "District": "জেলা",
  "Upazila": "উপজেলা",
  "Village / Area": "গ্রাম / এলাকা",
  "Additional address details": "বিস্তারিত ঠিকানা",
  "Enter village or area": "গ্রাম বা এলাকার নাম লিখুন",
  "House, road, landmark (optional)": "বাড়ি, রাস্তা বা পরিচিত স্থান (ঐচ্ছিক)",
  "Loading Bangladesh locations…": "বাংলাদেশের লোকেশনের তালিকা লোড হচ্ছে…",
  "Select division": "বিভাগ নির্বাচন করুন",
  "Select district": "জেলা নির্বাচন করুন",
  "Select upazila": "উপজেলা নির্বাচন করুন",
  "Select division first": "আগে বিভাগ নির্বাচন করুন",
  "Select district first": "আগে জেলা নির্বাচন করুন",
  "Location list unavailable — write your full address": "লোকেশনের তালিকা পাওয়া যায়নি — সম্পূর্ণ ঠিকানা লিখুন",
  "Location list could not load. Enter your full address below.": "লোকেশনের তালিকা লোড হয়নি। নিচে সম্পূর্ণ ঠিকানা লিখুন।",
  "Village, upazila, district, division, house/road": "গ্রাম, উপজেলা, জেলা, বিভাগ, বাড়ি/রাস্তা",
  "Delivery fee": "ডেলিভারি চার্জ",
  "Delivery": "ডেলিভারি",
  "Discounts & rewards": "ছাড় ও লয়্যালটি পয়েন্ট",
  "Your full name": "আপনার সম্পূর্ণ নাম",
  "Your email address": "আপনার ইমেইল ঠিকানা",
  "Enter promo code": "প্রোমো কোড লিখুন",
  "Enter transaction ID": "ট্রানজ্যাকশন আইডি লিখুন",
  "Sender mobile number": "প্রেরকের মোবাইল নম্বর",
  "bKash sender mobile number": "বিকাশ প্রেরকের মোবাইল নম্বর",
  "Nagad sender mobile number": "নগদ প্রেরকের মোবাইল নম্বর",
  "Pay with bKash": "বিকাশে পেমেন্ট",
  "Pay with Nagad": "নগদে পেমেন্ট",
  "Pay the full order amount in advance.": "অর্ডারের সম্পূর্ণ মূল্য অগ্রিম পরিশোধ করুন।",
  "Pay when your parcel arrives. Delivery charge may be paid in advance.": "পণ্য হাতে পেয়ে মূল্য পরিশোধ করুন। ডেলিভারি চার্জ অগ্রিম লাগতে পারে।",
  "Pay the full amount when your parcel arrives.": "পণ্য হাতে পেয়ে সম্পূর্ণ মূল্য পরিশোধ করুন।",
  "Pay the delivery charge now via bKash; pay the product amount on arrival.": "ডেলিভারি চার্জ এখন বিকাশে দিন; পণ্যের মূল্য হাতে পেয়ে পরিশোধ করুন।",
  "Choose payment method": "পেমেন্ট পদ্ধতি নির্বাচন করুন",
  "Full order payment": "সম্পূর্ণ অর্ডারের পেমেন্ট",
  "Payment details": "পেমেন্টের তথ্য",
  "Complete your payment": "পেমেন্ট সম্পন্ন করুন",
  "Pay full amount by bKash": "সম্পূর্ণ মূল্য বিকাশে পরিশোধ করুন",
  "Pay full amount by Nagad": "সম্পূর্ণ মূল্য নগদে পরিশোধ করুন",
  "Scan with your payment app": "পেমেন্ট অ্যাপ দিয়ে স্ক্যান করুন",
  "Payment QR code": "পেমেন্ট কিউআর কোড",
  "We will verify the transaction before processing your order.": "অর্ডার প্রক্রিয়া করার আগে আমরা লেনদেন যাচাই করব।",
  "Remaining Cash on Delivery": "ডেলিভারির সময় বাকি পরিশোধযোগ্য",
  "Total to pay now": "এখন মোট পরিশোধযোগ্য",
  "Place order · Cash on Delivery": "অর্ডার নিশ্চিত করুন · ক্যাশ অন ডেলিভারি",
  "Place order · Delivery paid by bKash": "অর্ডার নিশ্চিত করুন · বিকাশে ডেলিভারি চার্জ",
  "Place order · Paid by bKash": "অর্ডার নিশ্চিত করুন · বিকাশ",
  "Place order · Paid by Nagad": "অর্ডার নিশ্চিত করুন · নগদ",
  "Submitting your order…": "অর্ডার জমা হচ্ছে…",
  "Payment number not configured": "পেমেন্ট নম্বর সেট করা হয়নি",
  "bKash payment not configured": "বিকাশ পেমেন্ট চালু নেই",
  "Nagad payment not configured": "নগদ পেমেন্ট চালু নেই",
  "Unavailable": "উপলব্ধ নয়",
  "Please complete all required delivery fields.": "ডেলিভারির প্রয়োজনীয় সব তথ্য পূরণ করুন।",
  "Please complete your delivery address.": "সম্পূর্ণ ডেলিভারি ঠিকানা লিখুন।",
  "Please enter a valid email address.": "সঠিক ইমেইল ঠিকানা লিখুন।",
  "Please select at least one product to place your order.": "অর্ডার করতে অন্তত একটি পণ্য নির্বাচন করুন।",
  "Enter the sender mobile number used to make the payment.": "পেমেন্ট করতে ব্যবহৃত মোবাইল নম্বর লিখুন।",
  "Enter a valid Transaction ID (at least 6 characters).": "সঠিক ট্রানজ্যাকশন আইডি লিখুন (অন্তত ৬ অক্ষর)।",
  "Your order could not be submitted. Please check your details and try again.": "অর্ডার জমা দেওয়া যায়নি। তথ্য যাচাই করে আবার চেষ্টা করুন।",
  "Order response was incomplete. Please contact the store before trying again.": "অর্ডারের উত্তর অসম্পূর্ণ ছিল। আবার চেষ্টা করার আগে স্টোরে যোগাযোগ করুন।",
  "Order confirmed": "অর্ডার নিশ্চিত হয়েছে",
  "Order placed": "অর্ডার দেওয়া হয়েছে",
  "bKash · Full payment": "বিকাশ · সম্পূর্ণ পেমেন্ট",
  "Nagad · Full payment": "নগদ · সম্পূর্ণ পেমেন্ট",
  "Cash on Delivery · Delivery paid by bKash": "ক্যাশ অন ডেলিভারি · বিকাশে ডেলিভারি চার্জ",
  "Enter a coupon code first.": "প্রথমে কুপন কোড লিখুন।",
  "Checking coupon…": "কুপন যাচাই হচ্ছে…",
  "Coupon could not be applied.": "কুপন প্রয়োগ করা যায়নি।",
  "Increase quantity": "পরিমাণ বাড়ান",
  "Decrease quantity": "পরিমাণ কমান",
  "Close checkout": "চেকআউট বন্ধ করুন",
  "Close bag": "ব্যাগ বন্ধ করুন",
  "Close": "বন্ধ করুন",
  "Close menu": "মেনু বন্ধ করুন",
  "Open menu": "মেনু খুলুন",
  "Open cart": "কার্ট খুলুন",
  "Open shopping bag": "শপিং ব্যাগ খুলুন",
  "Customer account": "ক্রেতার অ্যাকাউন্ট",
  "Customer account — Sign in or create account": "ক্রেতার অ্যাকাউন্ট — সাইন ইন বা অ্যাকাউন্ট খুলুন",
  "Sign in or create account": "সাইন ইন অথবা অ্যাকাউন্ট খুলুন",
  "My account": "আমার অ্যাকাউন্ট",
  "Quick navigation": "দ্রুত নেভিগেশন",
  "Main navigation": "প্রধান নেভিগেশন",
  "Men's Collection": "পুরুষদের কালেকশন",
  "3.0 · Men's Collection": "৩.০ · পুরুষদের কালেকশন",
  "Men's Fashion": "পুরুষদের ফ্যাশন",
  "3.0 · Men's Fashion": "৩.০ · পুরুষদের ফ্যাশন",
  "Curated": "বাছাই করা",
  "Trending": "জনপ্রিয়",
  "Best seller": "সর্বাধিক বিক্রিত",
  "View details": "বিস্তারিত দেখুন",
  "Shop now": "এখনই কিনুন",
  "Buy now · Continue to checkout": "এখনই কিনুন · চেকআউটে যান",
  "Explore all": "সব দেখুন",
  "Explore our collection": "আমাদের কালেকশন দেখুন",
  "Explore collection": "কালেকশন দেখুন",
  "Browse all products →": "সব পণ্য দেখুন →",
  "Shop": "কেনাকাটা",
  "Shop the collection": "কালেকশন দেখুন",
  "Store announcement": "স্টোরের ঘোষণা",
  "Previous slide": "আগের স্লাইড",
  "Next slide": "পরের স্লাইড",
  "Choose slide": "স্লাইড নির্বাচন করুন",
  "Scroll categories left": "ক্যাটাগরি বামে স্ক্রল করুন",
  "Scroll categories right": "ক্যাটাগরি ডানে স্ক্রল করুন",
  "Product details": "পণ্যের বিস্তারিত",
  "Product photo": "পণ্যের ছবি",
  "Product photos": "পণ্যের ছবি",
  "Product price": "পণ্যের দাম",
  "Choose product photo": "পণ্যের ছবি নির্বাচন করুন",
  "Previous photo": "আগের ছবি",
  "Next photo": "পরের ছবি",
  "Image unavailable": "ছবি পাওয়া যাচ্ছে না",
  "Availability:": "স্টক:",
  "Material:": "উপাদান:",
  "Fit:": "ফিট:",
  "Sleeve Type:": "হাতার ধরন:",
  "Collar Type:": "কলারের ধরন:",
  "Waist Type:": "কোমরের ধরন:",
  "Length:": "দৈর্ঘ্য:",
  "Shoe Type:": "জুতার ধরন:",
  "Sole Type:": "সোলের ধরন:",
  "Closure:": "বন্ধ করার ধরন:",
  "Dial Size:": "ডায়ালের মাপ:",
  "Strap Type:": "স্ট্র্যাপের ধরন:",
  "Display:": "ডিসপ্লে:",
  "Style:": "স্টাইল:",
  "Neck Type:": "গলার ধরন:",
  "Available sizes:": "উপলব্ধ সাইজ:",
  "Available colours:": "উপলব্ধ রং:",
  "Available colours": "উপলব্ধ রং",
  "Select size": "সাইজ নির্বাচন করুন",
  "Select colour": "রং নির্বাচন করুন",
  "Select size and colour.": "সাইজ ও রং নির্বাচন করুন।",
  "Select size and colour to check availability.": "স্টক দেখতে সাইজ ও রং নির্বাচন করুন।",
  "Currently unavailable": "বর্তমানে পাওয়া যাচ্ছে না",
  "This product is currently out of stock.": "পণ্যটি বর্তমানে স্টকে নেই।",
  "Out of stock": "স্টক শেষ",
  "Please choose size and colour.": "সাইজ ও রং নির্বাচন করুন।",
  "Please select a size a colour.": "সাইজ ও রং নির্বাচন করুন।",
  "Please select a size.": "সাইজ নির্বাচন করুন।",
  "Please select a colour.": "রং নির্বাচন করুন।",
  "The bag would exceed available stock.": "ব্যাগে পণ্যের পরিমাণ স্টকের চেয়ে বেশি হবে।",
  "Could not save your bag. Please enable site storage and try again.": "ব্যাগ সংরক্ষণ করা যায়নি। ব্রাউজারের স্টোরেজ চালু করে আবার চেষ্টা করুন।",
  "Loading options…": "অপশন লোড হচ্ছে…",
  "Loading product...": "পণ্য লোড হচ্ছে…",
  "Unable to load this product. Please refresh or return to Collections.": "পণ্যটি লোড করা যায়নি। রিফ্রেশ করুন বা কালেকশনে ফিরে যান।",
  "Search shirts, shoes, watches…": "শার্ট, জুতা, ঘড়ি খুঁজুন…",
  "Search the collection": "কালেকশন খুঁজুন",
  "Close search": "সার্চ বন্ধ করুন",
  "Close filters": "ফিল্টার বন্ধ করুন",
  "Loading products…": "পণ্য লোড হচ্ছে…",
  "Popular picks": "জনপ্রিয় পণ্য",
  "View all products →": "সব পণ্য দেখুন →",
  "View all results →": "সব ফলাফল দেখুন →",
  "No products match your search. Try a different keyword.": "সার্চের সঙ্গে কোনো পণ্য মেলেনি। অন্য শব্দ দিয়ে খুঁজুন।",
  "Search is temporarily unavailable. Try opening the collection.": "সার্চ সাময়িকভাবে বন্ধ। কালেকশন খুলে দেখুন।",
  "Collection unavailable": "কালেকশন পাওয়া যাচ্ছে না",
  "Clear search & filters ×": "সার্চ ও ফিল্টার মুছুন ×",
  "Sort products": "পণ্য সাজান",
  "Checking current size and colour options…": "বর্তমান সাইজ ও রং যাচাই হচ্ছে…",
  "Variant stock could not be checked. Product stock will be used; confirm availability on the item page.": "সাইজ ও রং অনুযায়ী স্টক যাচাই করা যায়নি। পণ্যের পেজে স্টক নিশ্চিত করুন।",
  "Maximum price must be at least the minimum price.": "সর্বোচ্চ দাম সর্বনিম্ন দামের চেয়ে কম হতে পারে না।",
  "Recently viewed products": "সম্প্রতি দেখা পণ্য",
  "Measure your foot from heel to longest toe and compare with the product’s size guide.": "গোড়ালি থেকে সবচেয়ে লম্বা আঙুল পর্যন্ত পায়ের মাপ নিয়ে সাইজ গাইডের সঙ্গে মিলিয়ে দেখুন।",
  "Measure the waist and inseam of a well-fitting pair of trousers.": "ভালো ফিটিংয়ের প্যান্টের কোমর ও ভেতরের সেলাইয়ের দৈর্ঘ্য মাপুন।",
  "Measure the chest and length of a well-fitting shirt or top.": "ভালো ফিটিংয়ের শার্ট বা টপের বুক ও দৈর্ঘ্য মাপুন।",
  "Check the product’s size information before ordering.": "অর্ডার করার আগে পণ্যের সাইজের তথ্য যাচাই করুন।",
  "Exact measurements have not been supplied for this item.": "এই পণ্যের নির্দিষ্ট মাপ দেওয়া হয়নি।",
  "Shirts": "শার্ট",
  "T-Shirts": "টি-শার্ট",
  "Pants": "প্যান্ট",
  "Jeans": "জিন্স",
  "Shoes": "জুতা",
  "Watches": "ঘড়ি",
  "Accessories": "অ্যাক্সেসরিজ",
  "Sweatshirt": "সোয়েটশার্ট",
  "Jacket": "জ্যাকেট",
  "Black": "কালো",
  "Blue": "নীল",
  "Sky blue": "আকাশি নীল",
  "White": "সাদা",
  "Red": "লাল",
  "Green": "সবুজ",
  "Brown": "বাদামি",
  "Gold": "সোনালি",
  "Grey": "ধূসর",
  "Gray": "ধূসর",
  "Cream": "ক্রিম",
  "Default": "ডিফল্ট",
  "Any": "যেকোনো",
  "Regular": "রেগুলার",
  "Full Sleeve": "ফুল স্লিভ",
  "Short Sleeve": "হাফ স্লিভ",
  "Woven": "বোনা কাপড়",
  "Premium quality": "উন্নত মান",
  "Men's Clothing Collections in Bangladesh": "বাংলাদেশে পুরুষদের পোশাকের কালেকশন",
  "Discover pieces selected for quality, comfort and everyday style.": "গুণগত মান, আরাম ও প্রতিদিনের স্টাইলের জন্য বাছাইকৃত পণ্য দেখুন।",
  "The new standard of menswear": "পুরুষদের ফ্যাশনের নতুন মান",
  "Thoughtfully selected essentials. Elevated everyday style. Made for the way you move.": "যত্ন করে বাছাই করা প্রয়োজনীয় পণ্য। প্রতিদিনের স্টাইলে নতুন মাত্রা।",
  "Freshly selected": "নতুন বাছাইকৃত পণ্য",
  "We focus quality, not quantity.": "আমাদের লক্ষ্য গুণগত মান, পরিমাণ নয়।",
  "We focus quality,not quantity.": "আমাদের লক্ষ্য গুণগত মান, পরিমাণ নয়।",
  "Customer voice": "ক্রেতাদের মতামত",
  "Verified customer reviews": "যাচাইকৃত ক্রেতাদের রিভিউ",
  "No approved ratings yet.": "এখনো অনুমোদিত রেটিং নেই।",
  "No approved reviews yet. Be the first verified buyer.": "এখনো অনুমোদিত রিভিউ নেই। প্রথম যাচাইকৃত ক্রেতা হিসেবে রিভিউ দিন।",
  "Reviews are temporarily unavailable.": "রিভিউ সাময়িকভাবে পাওয়া যাচ্ছে না।",
  "Only customers with a Delivered order can submit a review. Enter the order number and checkout phone number.": "শুধু ডেলিভারি পাওয়া ক্রেতারাই রিভিউ দিতে পারবেন। অর্ডার নম্বর ও চেকআউটে ব্যবহৃত ফোন নম্বর লিখুন।",
  "Order number · OR-XXXXXXXX": "অর্ডার নম্বর · OR-XXXXXXXX",
  "Phone number used at checkout": "চেকআউটে ব্যবহৃত ফোন নম্বর",
  "Share your experience": "আপনার অভিজ্ঞতা জানান",
  "★ · Poor": "★ · খারাপ",
  "★★ · Fair": "★★ · মোটামুটি",
  "★★★ · Good": "★★★ · ভালো",
  "★★★★ · Very good": "★★★★ · খুব ভালো",
  "★★★★★ · Excellent": "★★★★★ · অসাধারণ",
  "Verifying your delivered order…": "আপনার ডেলিভারি সম্পন্ন অর্ডার যাচাই হচ্ছে…",
  "Verifying…": "যাচাই হচ্ছে…",
  "Could not submit your review. Please check the order details.": "রিভিউ জমা দেওয়া যায়নি। অর্ডারের তথ্য যাচাই করুন।",
  "Thank you! Your verified review has been sent for admin approval.": "ধন্যবাদ! আপনার রিভিউ অনুমোদনের জন্য পাঠানো হয়েছে।",
  "Related products. Scroll to see more.": "সংশ্লিষ্ট পণ্য। আরও দেখতে স্ক্রল করুন।",
  "Cash on Delivery · Delivery across Bangladesh · 7-day return policy": "ক্যাশ অন ডেলিভারি · সারা বাংলাদেশে ডেলিভারি · ৭ দিনের রিটার্ন পলিসি",
  "Cash on Delivery · Delivery across Bangladesh · 7-day returns": "ক্যাশ অন ডেলিভারি · সারা বাংলাদেশে ডেলিভারি · ৭ দিনের রিটার্ন",
  "I agree to receive product updates and offers. I can unsubscribe anytime.": "আমি পণ্যের আপডেট ও অফার পেতে সম্মত। যেকোনো সময় সাবস্ক্রিপশন বাতিল করতে পারব।",
  "Please agree to receive email updates.": "ইমেইল আপডেট পেতে সম্মতি দিন।",
  "Enter a valid email address.": "সঠিক ইমেইল ঠিকানা লিখুন।",
  "This email is already subscribed.": "এই ইমেইলটি আগেই সাবস্ক্রাইব করা হয়েছে।",
  "Subscription failed. Please try again later.": "সাবস্ক্রিপশন ব্যর্থ হয়েছে। পরে আবার চেষ্টা করুন।",
  "Get Outfit Reload offers and new collection alerts.": "Outfit Reload-এর অফার ও নতুন কালেকশনের আপডেট পান।",
  "Not now": "এখন নয়",
  "Dismiss promotion": "অফার বন্ধ করুন",
  "Privacy": "গোপনীয়তা",
  "Privacy Policy": "গোপনীয়তা নীতি",
  "Shipping Policy": "ডেলিভারি নীতি",
  "Return Policy": "রিটার্ন নীতি",
  "Returns": "রিটার্ন",
  "Terms & Conditions": "শর্তাবলি",
  "Terms": "শর্তাবলি",
  "About": "আমাদের সম্পর্কে",
  "Add to wishlist": "উইশলিস্টে যোগ করুন",
  "Remove from wishlist": "উইশলিস্ট থেকে সরান",
  "Your wishlist is empty. Tap the heart on a product to save it.": "উইশলিস্ট খালি। পণ্য সেভ করতে হার্ট আইকনে ট্যাপ করুন।",
  "Your wishlist is waiting.": "আপনার উইশলিস্ট প্রস্তুত হচ্ছে।",
  "Loading saved items…": "সংরক্ষিত পণ্য লোড হচ্ছে…",
  "No available saved products.": "সংরক্ষিত কোনো পণ্য পাওয়া যাচ্ছে না।",
  "Tap the heart on a product to save it here.": "পণ্য সেভ করতে হার্ট আইকনে ট্যাপ করুন।",
  "These products may have been removed from the collection.": "এই পণ্যগুলো কালেকশন থেকে সরানো হয়ে থাকতে পারে।",
  "Wishlist service could not load. Refresh the page or try again later.": "উইশলিস্ট লোড হয়নি। রিফ্রেশ করুন বা পরে চেষ্টা করুন।",
  "Your saved selection": "আপনার সংরক্ষিত পছন্দ",
  "Enter your order number and phone number used at checkout.": "অর্ডার নম্বর ও চেকআউটে ব্যবহৃত ফোন নম্বর লিখুন।",
  "Order could not be verified.": "অর্ডার যাচাই করা যায়নি।",
  "Order could not be verified": "অর্ডার যাচাই করা যায়নি",
  "Unable to look up this order right now.": "এখন অর্ডার খুঁজে দেখা যাচ্ছে না।",
  "We could not find an order matching those details. Check the order number and phone number, then try again.": "এই তথ্য দিয়ে কোনো অর্ডার পাওয়া যায়নি। অর্ডার ও ফোন নম্বর যাচাই করে আবার চেষ্টা করুন।",
  "Looking up…": "অর্ডার খোঁজা হচ্ছে…",
  "Check your connection or use Track Order below.": "ইন্টারনেট সংযোগ যাচাই করুন অথবা নিচে অর্ডার ট্র্যাক করুন।",
  "Pending · Payment is being reviewed": "অপেক্ষমাণ · পেমেন্ট যাচাই হচ্ছে",
  "Rejected · Payment was not accepted": "বাতিল · পেমেন্ট গ্রহণ করা হয়নি",
  "Verified · Payment confirmed": "যাচাই সম্পন্ন · পেমেন্ট নিশ্চিত",
  "Not required · Cash on Delivery": "প্রয়োজন নেই · ক্যাশ অন ডেলিভারি",
  "Account Settings": "অ্যাকাউন্ট সেটিংস",
  "Account options": "অ্যাকাউন্ট অপশন",
  "Account shortcuts": "অ্যাকাউন্ট শর্টকাট",
  "My Activity": "আমার কার্যক্রম",
  "Edit Profile": "প্রোফাইল সম্পাদনা",
  "Saved Details": "সংরক্ষিত তথ্য",
  "Delivery Address": "ডেলিভারি ঠিকানা",
  "Language · English": "ভাষা · বাংলা",
  "At least 8 characters": "অন্তত ৮ অক্ষর",
  "Enter password again": "পাসওয়ার্ড আবার লিখুন",
  "Your password": "আপনার পাসওয়ার্ড",
  "Your preferred delivery address": "আপনার পছন্দের ডেলিভারি ঠিকানা",
  "Create your account.": "আপনার অ্যাকাউন্ট তৈরি করুন।",
  "Create a free account to keep your orders together.": "সব অর্ডার এক জায়গায় রাখতে বিনামূল্যে অ্যাকাউন্ট খুলুন।",
  "Back to create account": "অ্যাকাউন্ট তৈরিতে ফিরে যান",
  "Verify your email.": "আপনার ইমেইল যাচাই করুন।",
  "Email verification code": "ইমেইল যাচাইকরণ কোড",
  "Enter 6–8 digit code": "৬–৮ সংখ্যার কোড লিখুন",
  "Enter the code sent to": "এই ঠিকানায় পাঠানো কোড লিখুন",
  "Enter the verification code sent to": "এই ঠিকানায় পাঠানো যাচাইকরণ কোড লিখুন",
  "Verify email": "ইমেইল যাচাই করুন",
  "Resend code": "কোড আবার পাঠান",
  "Enter the 6–8 digit code from your email.": "ইমেইল থেকে ৬–৮ সংখ্যার কোড লিখুন।",
  "Email verified. Opening your account…": "ইমেইল যাচাই সম্পন্ন। অ্যাকাউন্ট খুলছে…",
  "Use a password with at least 8 characters.": "অন্তত ৮ অক্ষরের পাসওয়ার্ড ব্যবহার করুন।",
  "Your passwords do not match.": "পাসওয়ার্ড দুটি মিলছে না।",
  "Could not create your account.": "অ্যাকাউন্ট তৈরি করা যায়নি।",
  "Could not verify your email.": "ইমেইল যাচাই করা যায়নি।",
  "Could not resend the code.": "কোড আবার পাঠানো যায়নি।",
  "Could not send the reset email.": "পাসওয়ার্ড রিসেট ইমেইল পাঠানো যায়নি।",
  "If an account exists for this email, a password reset link has been sent.": "এই ইমেইলে অ্যাকাউন্ট থাকলে পাসওয়ার্ড রিসেট লিংক পাঠানো হয়েছে।",
  "Enter your email address first, then choose Forgot password.": "প্রথমে ইমেইল লিখুন, তারপর পাসওয়ার্ড ভুলে গেছেন নির্বাচন করুন।",
  "Password updated. Please sign in.": "পাসওয়ার্ড আপডেট হয়েছে। সাইন ইন করুন।",
  "Your account is ready. Opening your dashboard…": "অ্যাকাউন্ট প্রস্তুত। ড্যাশবোর্ড খুলছে…",
  "Please sign in to view your account.": "অ্যাকাউন্ট দেখতে সাইন ইন করুন।",
  "Signing in…": "সাইন ইন হচ্ছে…",
  "Creating account…": "অ্যাকাউন্ট তৈরি হচ্ছে…",
  "Saving…": "সংরক্ষণ হচ্ছে…",
  "Your details have been saved.": "আপনার তথ্য সংরক্ষণ করা হয়েছে।",
  "Could not load your account.": "অ্যাকাউন্ট লোড করা যায়নি।",
  "Profile photo": "প্রোফাইল ছবি",
  "Change profile photo": "প্রোফাইল ছবি পরিবর্তন",
  "Profile photo updated successfully.": "প্রোফাইল ছবি আপডেট হয়েছে।",
  "Uploading profile photo…": "প্রোফাইল ছবি আপলোড হচ্ছে…",
  "Choose a JPG, PNG or WEBP image.": "JPG, PNG বা WEBP ছবি নির্বাচন করুন।",
  "Profile photo must be 5 MB or smaller.": "প্রোফাইল ছবির সাইজ সর্বোচ্চ ৫ এমবি হতে হবে।",
  "100 points = ৳10 voucher": "১০০ পয়েন্ট = ৳১০ ভাউচার",
  "Lifetime earned": "মোট অর্জিত",
  "Redeemed": "ব্যবহৃত",
  "Points activity": "পয়েন্টের কার্যক্রম",
  "Loading points activity…": "পয়েন্টের কার্যক্রম লোড হচ্ছে…",
  "Points to redeem": "ব্যবহার করতে চান এমন পয়েন্ট",
  "Create discount voucher": "ছাড়ের ভাউচার তৈরি করুন",
  "Creating voucher…": "ভাউচার তৈরি হচ্ছে…",
  "Copy code": "কোড কপি করুন",
  "Your one-time voucher": "আপনার একবার ব্যবহারযোগ্য ভাউচার",
  "Earn 1 point for every ৳100 of product subtotal after discounts. Points are added after your order is marked Delivered.": "ছাড়ের পর প্রতি ৳১০০ পণ্যমূল্যে ১ পয়েন্ট অর্জন করুন। ডেলিভারি সম্পন্ন হলে পয়েন্ট যোগ হবে।",
  "Paste this code in the Coupon Code field during checkout. Minimum order ৳300 · One order only · Valid for 30 days.": "চেকআউটে কুপন কোডের ঘরে কোডটি দিন। সর্বনিম্ন অর্ডার ৳৩০০ · একবার ব্যবহারযোগ্য · ৩০ দিন বৈধ।",
  "Redeem points in multiples of 100. Minimum 100 points.": "১০০-এর গুণিতকে পয়েন্ট ব্যবহার করুন। সর্বনিম্ন ১০০ পয়েন্ট।",
  "Voucher code copied.": "ভাউচার কোড কপি হয়েছে।",
  "Voucher created. Copy the code and apply it at checkout.": "ভাউচার তৈরি হয়েছে। কোড কপি করে চেকআউটে প্রয়োগ করুন।",
  "Could not create a voucher.": "ভাউচার তৈরি করা যায়নি।",
  "Earn at least 100 points from delivered orders to create a voucher.": "ভাউচার তৈরি করতে ডেলিভারি সম্পন্ন অর্ডার থেকে অন্তত ১০০ পয়েন্ট অর্জন করুন।",
  "Saved for later": "পরে দেখার জন্য সংরক্ষিত",
  "Good style. Better choices. Explore carefully selected essentials for your everyday look.": "সুন্দর স্টাইল, ভালো পছন্দ। প্রতিদিনের লুকের জন্য যত্নে বাছাই করা পণ্য দেখুন।",
  "Everyday essentials,": "প্রতিদিনের প্রয়োজনীয় পণ্য,",
  "elevated.": "নতুন মাত্রায়।",
  "Quality": "গুণগত মান",
  "Over": "সবার আগে",
  "Quantity": "পরিমাণ",
  "Questions & Answers": "প্রশ্ন ও উত্তর",
  "Questions and answers": "প্রশ্ন ও উত্তর",
  "Order details": "অর্ডারের বিস্তারিত",
  "We received your order.": "আমরা আপনার অর্ডার পেয়েছি।",
  "Your items are being prepared.": "আপনার পণ্য প্রস্তুত হচ্ছে।",
  "Your order has been confirmed.": "আপনার অর্ডার নিশ্চিত হয়েছে।",
  "Your order has been delivered.": "আপনার অর্ডার ডেলিভারি হয়েছে।",
  "Your order is on its way.": "আপনার অর্ডার পথে আছে।",
  "Orders placed while signed in appear here. Older guest orders can still be tracked using the order number and checkout phone number.": "সাইন ইন করে দেওয়া অর্ডার এখানে দেখাবে। আগের গেস্ট অর্ডার অর্ডার নম্বর ও চেকআউটের ফোন নম্বর দিয়ে ট্র্যাক করা যাবে।",
  "Today's visitors": "আজকের ভিজিটর",
  "This month's visitors": "এই মাসের ভিজিটর",
  "Visitors": "ভিজিটর",
  "Store notifications": "স্টোরের নোটিফিকেশন",
  "Payment guide": "পেমেন্ট গাইড",
  "Back to Outfit Reload": "Outfit Reload-এ ফিরে যান",
  "Pay your delivery charge": "ডেলিভারি চার্জ পরিশোধ করুন",
  "Send only the delivery fee with bKash. Pay the remaining product amount when your order arrives.": "শুধু ডেলিভারি চার্জ বিকাশে দিন। পণ্য হাতে পেলে বাকি মূল্য পরিশোধ করুন।",
  "Amount to send": "পাঠানোর পরিমাণ",
  "Send Money to this number": "এই নম্বরে Send Money করুন",
  "Personal bKash number": "ব্যক্তিগত বিকাশ নম্বর",
  "Copy number": "নম্বর কপি করুন",
  "Open your bKash app and select": "বিকাশ অ্যাপ খুলে নির্বাচন করুন",
  "Enter the number above and send exactly": "উপরের নম্বর লিখে সঠিক পরিমাণ পাঠান",
  "Confirm the payment and keep the TrxID from your confirmation SMS.": "পেমেন্ট নিশ্চিত করে SMS থেকে ট্রানজ্যাকশন আইডি সংরক্ষণ করুন।",
  "Enter your payment details": "পেমেন্টের তথ্য লিখুন",
  "Your bKash sender number": "বিকাশ প্রেরকের নম্বর",
  "The mobile number you used to send the money.": "যে মোবাইল নম্বর থেকে টাকা পাঠিয়েছেন।",
  "Find the TrxID in your bKash confirmation SMS.": "বিকাশের নিশ্চিতকরণ SMS থেকে TrxID খুঁজুন।",
  "Submit payment details": "পেমেন্টের তথ্য জমা দিন",
  "Testing mode:": "পরীক্ষামূলক মোড:",
  "This page does not verify or save payments yet. Your order will not be confirmed until real payment verification is connected. Never share your bKash PIN or OTP.": "এই পেজ এখনো পেমেন্ট যাচাই বা সংরক্ষণ করে না। প্রকৃত পেমেন্ট যাচাই চালু না হওয়া পর্যন্ত অর্ডার নিশ্চিত হবে না। বিকাশ পিন বা OTP কখনো শেয়ার করবেন না।"
});
  Object.assign(BN,{
  "We believe great style is not about having more. It's about choosing better. Welcome to Outfit Reload 3.0.": "আমরা বিশ্বাস করি সুন্দর স্টাইল মানে বেশি পণ্য নয়, বরং ভালো পছন্দ। Outfit Reload 3.0-এ স্বাগতম।",
  "Welcome to Outfit Reload 3.0.": "Outfit Reload 3.0-এ স্বাগতম।",
  "Outfit Reload 3.0 is a men's fashion brand built around a simple idea: quality should always come first.": "Outfit Reload 3.0 পুরুষদের ফ্যাশন ব্র্যান্ড। আমাদের মূল ধারণা: গুণগত মান সবার আগে।",
  "We believe clothing is more than something you wear. It is a reflection of your personality, confidence and everyday lifestyle.": "আমরা বিশ্বাস করি পোশাক শুধু পরার জিনিস নয়। এটি আপনার ব্যক্তিত্ব, আত্মবিশ্বাস ও দৈনন্দিন জীবনধারার প্রতিফলন।",
  "Our goal is to bring together carefully selected fashion essentials that make everyday dressing feel simple, comfortable and confident.": "আমাদের লক্ষ্য যত্নে বাছাই করা ফ্যাশন পণ্য একত্র করা, যাতে প্রতিদিনের পোশাক সহজ, আরামদায়ক ও আত্মবিশ্বাসী হয়।",
  "QUALITY · STYLE · CONFIDENCE": "গুণগত মান · স্টাইল · আত্মবিশ্বাস",
  "“We focus quality, not quantity.”": "“আমাদের লক্ষ্য গুণগত মান, পরিমাণ নয়।”",
  "OUR PHILOSOPHY": "আমাদের দর্শন",
  "WHAT WE BELIEVE": "আমাদের বিশ্বাস",
  "We believe in thoughtful choices, timeless style and value that goes beyond appearance. We aim to make shopping for men's fashion straightforward, enjoyable and reliable.": "আমরা বিবেচনাপূর্ণ পছন্দ, চিরায়ত স্টাইল ও বাহ্যিক সৌন্দর্যের বাইরের মূল্যকে গুরুত্ব দিই। পুরুষদের ফ্যাশন কেনাকাটা সহজ, উপভোগ্য ও নির্ভরযোগ্য করাই আমাদের লক্ষ্য।",
  "We put quality and product value at the heart of our selection.": "আমাদের পণ্য নির্বাচনে গুণগত মান ও মূল্যকে অগ্রাধিকার দিই।",
  "Fashion essentials that help you feel comfortable and confident every day.": "প্রতিদিন আরাম ও আত্মবিশ্বাস দেওয়ার মতো প্রয়োজনীয় ফ্যাশন পণ্য।",
  "We aim to make every shopping experience clear, helpful and dependable.": "প্রতিটি কেনাকাটার অভিজ্ঞতা পরিষ্কার, সহায়ক ও নির্ভরযোগ্য করতে চাই।",
  "Our mission is to make quality-focused men's fashion accessible through a carefully selected collection, clear product information and customer-focused service.": "যত্নে বাছাই করা কালেকশন, পরিষ্কার পণ্যের তথ্য ও ক্রেতাকেন্দ্রিক সেবার মাধ্যমে মানসম্মত পুরুষদের ফ্যাশন সহজলভ্য করাই আমাদের লক্ষ্য।",
  "We Want You to Shop with Confidence.": "আমরা চাই আপনি আত্মবিশ্বাসের সঙ্গে কেনাকাটা করুন।",
  "From exploring our collections to receiving your order, we want your experience with Outfit Reload 3.0 to be simple and transparent. We continue working to improve our products, service and shopping experience.": "কালেকশন দেখা থেকে অর্ডার পাওয়া পর্যন্ত Outfit Reload 3.0-এর অভিজ্ঞতা সহজ ও স্বচ্ছ রাখতে চাই। পণ্য, সেবা ও কেনাকাটার অভিজ্ঞতা উন্নত করতে আমরা কাজ করে যাচ্ছি।",
  "Explore the collection and discover your next favourite piece.": "কালেকশন দেখে আপনার পরবর্তী পছন্দের পণ্য খুঁজুন।",
  "For questions about products, an order, delivery, returns or your Outfit Reload account, contact our customer service team.": "পণ্য, অর্ডার, ডেলিভারি, রিটার্ন বা আপনার Outfit Reload অ্যাকাউন্টের বিষয়ে কাস্টমার সার্ভিসে যোগাযোগ করুন।",
  "To help us assist you, include your order number (if your question is about an order) and the phone number used at checkout. Do not send your account password, payment PIN or one-time verification codes.": "সহায়তা পেতে অর্ডারসংক্রান্ত প্রশ্নের ক্ষেত্রে অর্ডার নম্বর ও চেকআউটে ব্যবহৃত ফোন নম্বর দিন। অ্যাকাউন্টের পাসওয়ার্ড, পেমেন্ট পিন বা একবারের যাচাইকরণ কোড পাঠাবেন না।",
  "You can also check an order using the": "আপনি অর্ডারের অবস্থা দেখতে পারেন",
  "order tracking section": "অর্ডার ট্র্যাকিং অংশে",
  "ORDER DELIVERY": "অর্ডার ডেলিভারি",
  "Delivery information for orders placed through Outfit Reload 3.0.": "Outfit Reload 3.0-এ দেওয়া অর্ডারের ডেলিভারি তথ্য।",
  "Delivery coverage": "ডেলিভারি এলাকা",
  "Outfit Reload 3.0 currently offers delivery across Bangladesh. During checkout, select the delivery area and enter a complete address and reachable phone number.": "Outfit Reload 3.0 বর্তমানে সারা বাংলাদেশে ডেলিভারি দেয়। চেকআউটে ডেলিভারি এলাকা নির্বাচন করে সম্পূর্ণ ঠিকানা ও যোগাযোগযোগ্য ফোন নম্বর লিখুন।",
  "Delivery charges": "ডেলিভারি চার্জ",
  "The applicable delivery charge is shown during checkout before you place your order. The charge may differ depending on the delivery area and the current store settings.": "অর্ডার দেওয়ার আগে চেকআউটে প্রযোজ্য ডেলিভারি চার্জ দেখানো হয়। এলাকা ও স্টোরের বর্তমান সেটিংস অনুযায়ী চার্জ পরিবর্তিত হতে পারে।",
  "Delivery time and updates": "ডেলিভারির সময় ও আপডেট",
  "Delivery time can vary by destination, product availability, courier operations and other circumstances. We do not publish a guaranteed delivery timeframe on this page. If you need an update, use your order number and checkout phone number in our": "গন্তব্য, পণ্যের প্রাপ্যতা, কুরিয়ার কার্যক্রম ও অন্যান্য পরিস্থিতি অনুযায়ী ডেলিভারির সময় পরিবর্তিত হতে পারে। এই পেজে নিশ্চিত ডেলিভারির সময় উল্লেখ করা হয় না। আপডেট পেতে অর্ডার নম্বর ও চেকআউটের ফোন নম্বর ব্যবহার করুন আমাদের",
  "section or contact customer service.": "অংশে অথবা কাস্টমার সার্ভিসে যোগাযোগ করুন।",
  "Payment on delivery": "ডেলিভারির সময় পেমেন্ট",
  "Cash on Delivery is offered at checkout. If the store's bKash delivery-charge option is enabled, the delivery charge must be paid through the displayed bKash instructions and the remaining product amount is payable on delivery. The available payment method is shown during checkout.": "চেকআউটে ক্যাশ অন ডেলিভারি পাওয়া যায়। স্টোরের বিকাশ ডেলিভারি চার্জ অপশন চালু থাকলে প্রদর্শিত নির্দেশনা অনুযায়ী ডেলিভারি চার্জ বিকাশে পরিশোধ করতে হবে এবং বাকি পণ্যমূল্য ডেলিভারির সময় দিতে হবে। উপলব্ধ পেমেন্ট পদ্ধতি চেকআউটে দেখানো হয়।",
  "Incorrect address or unavailable delivery": "ভুল ঠিকানা বা ডেলিভারি সম্ভব না হলে",
  "Please check your phone number and delivery address before placing an order. If delivery cannot be completed or your details need to be corrected, contact customer service as soon as possible and quote your order number.": "অর্ডারের আগে ফোন নম্বর ও ডেলিভারি ঠিকানা যাচাই করুন। ডেলিভারি সম্পন্ন না হলে বা তথ্য সংশোধনের প্রয়োজন হলে দ্রুত কাস্টমার সার্ভিসে যোগাযোগ করে অর্ডার নম্বর দিন।",
  "Need help?": "সহায়তা প্রয়োজন?",
  "Call": "কল করুন",
  "or visit our": "অথবা আমাদের",
  "page.": "পেজে যান।",
  "Our return information and how to contact us if an order does not meet expectations.": "রিটার্নের তথ্য এবং অর্ডার প্রত্যাশা পূরণ না করলে যোগাযোগের পদ্ধতি।",
  "7-day return policy": "৭ দিনের রিটার্ন পলিসি",
  "Our product-shopping pages state that a 7-day return policy applies. If you need to request a return, contact customer service within 7 days of receiving your order and provide your order number and the phone number used at checkout.": "পণ্যের কেনাকাটার পেজে ৭ দিনের রিটার্ন পলিসি উল্লেখ করা আছে। রিটার্নের আবেদন করতে অর্ডার পাওয়ার ৭ দিনের মধ্যে কাস্টমার সার্ভিসে যোগাযোগ করে অর্ডার নম্বর ও চেকআউটে ব্যবহৃত ফোন নম্বর দিন।",
  "How to request a return": "রিটার্নের আবেদন করার পদ্ধতি",
  "Contact customer service at": "কাস্টমার সার্ভিসে যোগাযোগ করুন",
  "within 7 days of receiving the order.": "অর্ডার পাওয়ার ৭ দিনের মধ্যে।",
  "Share your order number and explain the reason for the request.": "অর্ডার নম্বর দিন এবং আবেদনের কারণ ব্যাখ্যা করুন।",
  "Our team will review the request and provide the next steps.": "আমাদের টিম আবেদন পর্যালোচনা করে পরবর্তী ধাপ জানাবে।",
  "Return approval and refunds": "রিটার্ন অনুমোদন ও রিফান্ড",
  "Return eligibility, product condition requirements, collection or shipping arrangements and any applicable refund method must be confirmed by customer service for the specific order before sending an item back. Please do not dispatch a return until our team has provided instructions. This page does not promise an automatic refund or a particular refund-processing time.": "পণ্য ফেরত পাঠানোর আগে সংশ্লিষ্ট অর্ডারের রিটার্নযোগ্যতা, পণ্যের অবস্থার প্রয়োজনীয়তা, সংগ্রহ বা শিপিং ব্যবস্থা ও প্রযোজ্য রিফান্ড পদ্ধতি কাস্টমার সার্ভিস থেকে নিশ্চিত করতে হবে। টিমের নির্দেশনা পাওয়ার আগে পণ্য ফেরত পাঠাবেন না। এই পেজ স্বয়ংক্রিয় রিফান্ড বা নির্দিষ্ট রিফান্ড-প্রক্রিয়ার সময়ের প্রতিশ্রুতি দেয় না।",
  "Damaged, incorrect or missing items": "ক্ষতিগ্রস্ত, ভুল বা অনুপস্থিত পণ্য",
  "If an item arrives damaged, incorrect or incomplete, contact us promptly with your order details and a clear description of the issue so we can review it.": "পণ্য ক্ষতিগ্রস্ত, ভুল বা অসম্পূর্ণ অবস্থায় এলে দ্রুত অর্ডারের তথ্য ও সমস্যার স্পষ্ট বিবরণসহ যোগাযোগ করুন, যাতে আমরা পর্যালোচনা করতে পারি।",
  "For all return enquiries, use our": "রিটার্ন সংক্রান্ত সব প্রশ্নের জন্য আমাদের",
  "page or call": "পেজ ব্যবহার করুন অথবা কল করুন",
  "YOUR INFORMATION": "আপনার তথ্য",
  "This policy explains what information may be collected when you browse, create an account or place an order with Outfit Reload 3.0.": "Outfit Reload 3.0-এ ব্রাউজ, অ্যাকাউন্ট তৈরি বা অর্ডার করার সময় কী তথ্য সংগ্রহ করা হতে পারে, এই নীতিতে তা ব্যাখ্যা করা হয়েছে।",
  "1. Information we collect": "১. আমরা যে তথ্য সংগ্রহ করি",
  "When you use Outfit Reload 3.0, we may collect information you provide during shopping or account use, including your name, email address, phone number, delivery address, account details, order details, product reviews and information you submit when contacting us.": "Outfit Reload 3.0 ব্যবহারের সময় কেনাকাটা বা অ্যাকাউন্টে দেওয়া তথ্য, যেমন নাম, ইমেইল, ফোন নম্বর, ডেলিভারি ঠিকানা, অ্যাকাউন্ট ও অর্ডারের তথ্য, পণ্যের রিভিউ এবং যোগাযোগের সময় দেওয়া তথ্য সংগ্রহ করা হতে পারে।",
  "When you browse the site, basic technical information may also be processed by the hosting platform and services needed to operate the website.": "সাইট ব্রাউজ করার সময় হোস্টিং প্ল্যাটফর্ম ও ওয়েবসাইট পরিচালনায় প্রয়োজনীয় সেবা কিছু মৌলিক প্রযুক্তিগত তথ্য প্রক্রিয়া করতে পারে।",
  "2. How we use information": "২. আমরা কীভাবে তথ্য ব্যবহার করি",
  "To create and maintain customer accounts.": "ক্রেতার অ্যাকাউন্ট তৈরি ও পরিচালনার জন্য।",
  "To process orders, arrange delivery and provide order updates.": "অর্ডার প্রক্রিয়া, ডেলিভারি ও অর্ডারের আপডেটের জন্য।",
  "To verify order enquiries and bKash delivery-payment details where that checkout option is enabled.": "অর্ডারসংক্রান্ত প্রশ্ন ও বিকাশ ডেলিভারি পেমেন্টের তথ্য যাচাইয়ের জন্য, যেখানে অপশনটি চালু থাকে।",
  "To respond to customer questions and manage product reviews.": "ক্রেতার প্রশ্নের উত্তর ও পণ্যের রিভিউ পরিচালনার জন্য।",
  "To maintain, troubleshoot and improve the website and prevent misuse.": "ওয়েবসাইট রক্ষণাবেক্ষণ, সমস্যা সমাধান, উন্নয়ন ও অপব্যবহার রোধের জন্য।",
  "3. Service providers and data storage": "৩. সেবা প্রদানকারী ও তথ্য সংরক্ষণ",
  "Outfit Reload 3.0 uses Supabase services for parts of its account, database and website functionality. Information needed for these functions may be processed and stored by that provider on our behalf. We do not publish customer passwords or payment PINs.": "Outfit Reload 3.0 অ্যাকাউন্ট, ডেটাবেস ও ওয়েবসাইটের কিছু কার্যকারিতার জন্য Supabase ব্যবহার করে। এসব কাজের প্রয়োজনীয় তথ্য আমাদের পক্ষে ওই সেবা প্রদানকারী প্রক্রিয়া ও সংরক্ষণ করতে পারে। আমরা ক্রেতার পাসওয়ার্ড বা পেমেন্ট পিন প্রকাশ করি না।",
  "4. Cookies, advertising and third parties": "৪. কুকি, বিজ্ঞাপন ও তৃতীয় পক্ষ",
  "The website may use browser storage or similar technologies to remember shopping-related information and improve site functionality. If third-party advertising, including Google AdSense, is enabled, Google and its partners may use cookies or similar technologies to serve, measure and personalise ads as permitted by their policies and applicable law. Visitors can manage advertising personalisation through Google's ad settings. Third-party websites and services have their own privacy policies.": "কেনাকাটার তথ্য মনে রাখা ও সাইটের কার্যকারিতা উন্নত করতে ব্রাউজার স্টোরেজ বা অনুরূপ প্রযুক্তি ব্যবহার করা হতে পারে। Google AdSense-সহ তৃতীয় পক্ষের বিজ্ঞাপন চালু থাকলে Google ও তার অংশীদাররা তাদের নীতি ও প্রযোজ্য আইন অনুযায়ী বিজ্ঞাপন প্রদর্শন, পরিমাপ ও ব্যক্তিকরণে কুকি বা অনুরূপ প্রযুক্তি ব্যবহার করতে পারে। দর্শক Google-এর বিজ্ঞাপন সেটিংস থেকে ব্যক্তিকরণ নিয়ন্ত্রণ করতে পারেন। তৃতীয় পক্ষের ওয়েবসাইট ও সেবার নিজস্ব গোপনীয়তা নীতি আছে।",
  "5. Data sharing": "৫. তথ্য শেয়ার",
  "We use information when needed to operate the store, process and deliver orders, provide customer support, maintain the website or comply with legal obligations. We do not intentionally make customer account or order details publicly available. We do not ask customers to share account passwords, bKash PINs or one-time codes with us.": "স্টোর পরিচালনা, অর্ডার প্রক্রিয়া ও ডেলিভারি, ক্রেতা সহায়তা, ওয়েবসাইট রক্ষণাবেক্ষণ বা আইনি বাধ্যবাধকতা পালনে প্রয়োজনমতো তথ্য ব্যবহার করি। ক্রেতার অ্যাকাউন্ট বা অর্ডারের তথ্য ইচ্ছাকৃতভাবে প্রকাশ্যে দিই না। অ্যাকাউন্ট পাসওয়ার্ড, বিকাশ পিন বা একবারের কোড আমাদের সঙ্গে শেয়ার করতে বলি না।",
  "6. Data retention and your choices": "৬. তথ্য সংরক্ষণ ও আপনার পছন্দ",
  "We retain information for as long as reasonably needed for account services, order records, customer support and legitimate business or legal purposes. You may contact us to ask about the personal information associated with your account or to request correction or deletion where applicable. Some order or transaction records may need to be retained.": "অ্যাকাউন্ট সেবা, অর্ডার রেকর্ড, ক্রেতা সহায়তা এবং বৈধ ব্যবসায়িক বা আইনি উদ্দেশ্যে যুক্তিসঙ্গতভাবে যত দিন প্রয়োজন তথ্য সংরক্ষণ করি। অ্যাকাউন্টের ব্যক্তিগত তথ্য সম্পর্কে জানতে বা প্রযোজ্য ক্ষেত্রে সংশোধন কিংবা মুছে ফেলার অনুরোধ করতে যোগাযোগ করতে পারেন। কিছু অর্ডার বা লেনদেনের রেকর্ড রেখে দেওয়া প্রয়োজন হতে পারে।",
  "7. Children's privacy": "৭. শিশুদের গোপনীয়তা",
  "Our website is a general fashion-shopping service and is not intended to knowingly collect personal information from children without appropriate consent.": "আমাদের ওয়েবসাইট সাধারণ ফ্যাশন কেনাকাটার সেবা। যথাযথ সম্মতি ছাড়া জেনেশুনে শিশুদের ব্যক্তিগত তথ্য সংগ্রহ করার উদ্দেশ্যে এটি তৈরি নয়।",
  "8. Changes and contact": "৮. পরিবর্তন ও যোগাযোগ",
  "We may update this policy when our services or legal requirements change. The updated version will be posted on this page. For privacy questions, contact": "সেবা বা আইনি প্রয়োজন পরিবর্তিত হলে নীতিটি আপডেট করতে পারি। আপডেট সংস্করণ এই পেজে প্রকাশ করা হবে। গোপনীয়তার প্রশ্নে যোগাযোগ করুন",
  "or use our": "অথবা আমাদের",
  "Last updated:": "সর্বশেষ আপডেট:",
  "23 November 2026": "২৩ নভেম্বর ২০২৬",
  "PLEASE READ": "অনুগ্রহ করে পড়ুন",
  "These terms explain the basic conditions for browsing and shopping with Outfit Reload 3.0.": "Outfit Reload 3.0 ব্রাউজ ও কেনাকাটার মৌলিক শর্তগুলো এখানে ব্যাখ্যা করা হয়েছে।",
  "1. About these terms": "১. এই শর্তগুলো সম্পর্কে",
  "These Terms & Conditions apply when you browse or shop through the Outfit Reload 3.0 website. By using the website, you agree to use it lawfully and not to interfere with its operation or other customers' use.": "Outfit Reload 3.0 ওয়েবসাইট ব্রাউজ বা কেনাকাটার সময় এই শর্তাবলি প্রযোজ্য। ওয়েবসাইট ব্যবহার করে আপনি আইনসম্মতভাবে এটি ব্যবহার করতে এবং এর কার্যক্রম বা অন্য ক্রেতার ব্যবহারে বাধা না দিতে সম্মত হন।",
  "2. Products and availability": "২. পণ্য ও প্রাপ্যতা",
  "We aim to display product descriptions, images, prices and availability as accurately as possible. Product availability, displayed details and prices may change. If an item becomes unavailable or an obvious listing error affects an order, we may contact you to explain the available options before fulfilling it.": "পণ্যের বিবরণ, ছবি, দাম ও প্রাপ্যতা যথাসম্ভব সঠিকভাবে দেখাতে চেষ্টা করি। প্রাপ্যতা, দেখানো তথ্য ও দাম পরিবর্তিত হতে পারে। কোনো পণ্য অনুপলব্ধ হলে বা তালিকার স্পষ্ট ভুল অর্ডারে প্রভাব ফেললে অর্ডার পূরণের আগে সম্ভব অপশন জানাতে যোগাযোগ করতে পারি।",
  "3. Orders": "৩. অর্ডার",
  "Submitting an order is a request to purchase the selected products. We may contact you to verify order or delivery details. An order may be delayed or cancelled where stock, contact details, payment verification or delivery circumstances prevent fulfilment. Order status can be checked using the order number and checkout phone number.": "অর্ডার জমা দেওয়া নির্বাচিত পণ্য কেনার অনুরোধ। অর্ডার বা ডেলিভারির তথ্য যাচাই করতে যোগাযোগ করতে পারি। স্টক, যোগাযোগের তথ্য, পেমেন্ট যাচাই বা ডেলিভারির পরিস্থিতিতে অর্ডার পূরণ সম্ভব না হলে বিলম্ব বা বাতিল হতে পারে। অর্ডার নম্বর ও চেকআউটের ফোন নম্বর দিয়ে অবস্থা দেখা যায়।",
  "4. Prices and payment": "৪. দাম ও পেমেন্ট",
  "Prices and delivery charges are displayed in Bangladeshi Taka (৳) unless stated otherwise. The checkout page shows the applicable delivery fee and available payment method. Cash on Delivery is available. If bKash delivery-charge payment is enabled, only the delivery charge is paid through bKash as instructed at checkout; the remaining product amount is payable on delivery. Never share your bKash PIN or one-time codes.": "অন্যভাবে উল্লেখ না থাকলে দাম ও ডেলিভারি চার্জ বাংলাদেশি টাকায় (৳) দেখানো হয়। চেকআউটে প্রযোজ্য ডেলিভারি ফি ও উপলব্ধ পেমেন্ট পদ্ধতি দেখানো হয়। ক্যাশ অন ডেলিভারি পাওয়া যায়। বিকাশে ডেলিভারি চার্জ পেমেন্ট চালু থাকলে চেকআউটের নির্দেশনা অনুযায়ী শুধু ডেলিভারি চার্জ বিকাশে দিতে হবে; বাকি পণ্যমূল্য ডেলিভারির সময় পরিশোধযোগ্য। বিকাশ পিন বা একবারের কোড কখনো শেয়ার করবেন না।",
  "5. Delivery and returns": "৫. ডেলিভারি ও রিটার্ন",
  "Delivery coverage and charges are described in our": "ডেলিভারির এলাকা ও চার্জ বর্ণনা করা হয়েছে আমাদের",
  ". Our product pages state a 7-day return policy; return requests are reviewed under our": "পেজে। পণ্যের পেজে ৭ দিনের রিটার্ন পলিসি উল্লেখ আছে; রিটার্নের আবেদন পর্যালোচনা হয় আমাদের",
  ". Contact customer service before sending any item back.": "অনুযায়ী। পণ্য ফেরত পাঠানোর আগে কাস্টমার সার্ভিসে যোগাযোগ করুন।",
  "6. Customer accounts": "৬. ক্রেতার অ্যাকাউন্ট",
  "You are responsible for providing accurate account and delivery information and keeping your login credentials confidential. Notify us if you believe your account has been used without permission. Do not share your password or payment PIN with anyone.": "সঠিক অ্যাকাউন্ট ও ডেলিভারির তথ্য দেওয়া এবং লগইন তথ্য গোপন রাখা আপনার দায়িত্ব। অনুমতি ছাড়া অ্যাকাউন্ট ব্যবহার হয়েছে মনে হলে আমাদের জানান। পাসওয়ার্ড বা পেমেন্ট পিন কারও সঙ্গে শেয়ার করবেন না।",
  "7. Reviews and website use": "৭. রিভিউ ও ওয়েবসাইট ব্যবহার",
  "Reviews and other submissions must be lawful, relevant and respectful. Do not submit false, abusive, infringing or harmful content, or attempt to disrupt, probe or misuse the website or its services.": "রিভিউ ও অন্যান্য জমা দেওয়া তথ্য আইনসম্মত, প্রাসঙ্গিক ও সম্মানজনক হতে হবে। মিথ্যা, অপমানজনক, অধিকার লঙ্ঘনকারী বা ক্ষতিকর বিষয় জমা দেবেন না এবং ওয়েবসাইট বা সেবা ব্যাহত, অননুমোদিতভাবে অনুসন্ধান বা অপব্যবহারের চেষ্টা করবেন না।",
  "8. Third-party services": "৮. তৃতীয় পক্ষের সেবা",
  "The website may rely on third-party services or link to external websites. Those services are governed by their own terms and policies. We are not responsible for content or practices on external websites that we do not operate.": "ওয়েবসাইট তৃতীয় পক্ষের সেবার ওপর নির্ভর করতে পারে বা বাইরের ওয়েবসাইটের লিংক দিতে পারে। ওই সেবাগুলোর নিজস্ব শর্ত ও নীতি আছে। আমরা পরিচালনা করি না এমন বাহ্যিক ওয়েবসাইটের বিষয়বস্তু বা কার্যপ্রণালীর জন্য দায়ী নই।",
  "9. Changes and contact": "৯. পরিবর্তন ও যোগাযোগ",
  "We may update these terms as the store changes. The current version will be posted on this page. For questions, contact": "স্টোরের পরিবর্তনের সঙ্গে এই শর্তগুলো আপডেট করা হতে পারে। বর্তমান সংস্করণ এই পেজে প্রকাশ করা হবে। প্রশ্ন থাকলে যোগাযোগ করুন",
  "or visit": "অথবা যান",
  "Style Journal": "স্টাইল জার্নাল",
  "Back to shop": "দোকানে ফিরে যান",
  "Dress well.": "সুন্দর পোশাক পরুন।",
  "Wear it your way.": "নিজের স্টাইলে পরুন।",
  "Straightforward guides for building a useful wardrobe: how clothes should fit, how to care for everyday fabrics, and how to put outfits together with confidence. Articles are available in English and Bangla.": "কাজের পোশাকের সংগ্রহ গড়ার সহজ গাইড: পোশাকের ফিট, কাপড়ের যত্ন ও আত্মবিশ্বাসের সঙ্গে আউটফিট সাজানোর উপায়। নিবন্ধগুলো ইংরেজি ও বাংলায় পাওয়া যায়।",
  "FIT & WARDROBE · 6 MIN READ": "ফিট ও পোশাক · ৬ মিনিটে পড়ুন",
  "How Should a T-Shirt Fit?": "টি-শার্টের ফিট কেমন হওয়া উচিত?",
  "A practical checklist for shoulder seams, sleeves, body length and comfort before choosing a T-shirt.": "টি-শার্ট বাছাইয়ের আগে কাঁধের সেলাই, হাতা, দৈর্ঘ্য ও আরামের সহজ চেকলিস্ট।",
  "Read the guide": "গাইড পড়ুন",
  "WARDROBE BASICS · 7 MIN READ": "পোশাকের মৌলিক বিষয় · ৭ মিনিটে পড়ুন",
  "Build a Versatile Men's Wardrobe": "পুরুষদের বহুমুখী পোশাকের সংগ্রহ গড়ুন",
  "Start with useful pieces, repeatable colour combinations and clothes that work for your daily routine.": "কাজের পোশাক, সহজে মিলিয়ে নেওয়া রং ও দৈনন্দিন ব্যবহারের উপযোগী পোশাক দিয়ে শুরু করুন।",
  "CLOTHING CARE · 6 MIN READ": "পোশাকের যত্ন · ৬ মিনিটে পড়ুন",
  "Make Your Clothes Last Longer": "পোশাক দীর্ঘদিন ভালো রাখুন",
  "Simple washing, drying, storage and repair habits that help everyday clothes keep their shape.": "সহজ ধোয়া, শুকানো, সংরক্ষণ ও মেরামতের অভ্যাসে প্রতিদিনের পোশাকের আকৃতি বজায় রাখুন।",
  "How Should a T-Shirt Fit? A Practical Men's Guide": "টি-শার্টের ফিট কেমন হওয়া উচিত? পুরুষদের জন্য ব্যবহারিক গাইড",
  "How to Make Your Clothes Last Longer: Everyday Care Tips": "পোশাক দীর্ঘদিন ভালো রাখার উপায়: প্রতিদিনের যত্ন",
  "Build a Versatile Men's Wardrobe: A Simple Starting Guide": "পুরুষদের বহুমুখী পোশাকের সংগ্রহ: শুরুর সহজ গাইড",
  "← More guides in the Style Journal": "← স্টাইল জার্নালে আরও গাইড",
  "/ CLOTHING CARE": "/ পোশাকের যত্ন",
  "/ FIT & WARDROBE": "/ ফিট ও পোশাক",
  "/ WARDROBE BASICS": "/ পোশাকের মৌলিক বিষয়"
});
  const ATTRS=['placeholder','title','aria-label','alt'];
  Object.assign(BN,{
    'No approved reviews yet. Be the first verified buyer to review this product.':'এখনো অনুমোদিত রিভিউ নেই। প্রথম যাচাইকৃত ক্রেতা হিসেবে রিভিউ দিন।',
    'Your bag changed. Apply your coupon again.':'ব্যাগে পরিবর্তন হয়েছে। কুপনটি আবার প্রয়োগ করুন।',
    'Unable to load this section. Please refresh.':'এই অংশটি লোড হয়নি। পেজটি রিফ্রেশ করুন।',
    'Could not load products.':'পণ্যগুলো লোড হয়নি।','Try again':'আবার চেষ্টা করুন',
    'ORDER UPDATES':'অর্ডারের আপডেট',
    'Be the first to share your experience with Outfit Reload.':'Outfit Reload-এর সঙ্গে আপনার অভিজ্ঞতা সবার আগে জানান।',
    'Usual size':'সাধারণ সাইজ',
    'Filter by rating':'রেটিং অনুযায়ী দেখুন'
  });
  const KEY_UI='or_language', skip='[data-or-no-translate],script,style,code,textarea,noscript';
  const norm=s=>String(s??'').replace(/\s+/g,' ').trim().toLocaleLowerCase('en');
  const dict=new Map(Object.entries(BN).map(([k,v])=>[norm(k),v.trim()]));
  const variants=new Map([['the new standard of menswear','পুরুষদের ফ্যাশনের নতুন মান'],['no products found','কোনো পণ্য পাওয়া যায়নি'],['no products match your filters.','ফিল্টারের সঙ্গে কোনো পণ্য মেলেনি।']]);
  const brand=()=>document.documentElement.dataset.storeBrand||'Outfit Reload 3.0';
  const bnDigits=s=>String(s).replace(/[0-9]/g,d=>'০১২৩৪৫৬৭৮৯'[+d]);
  const enDigits=s=>String(s).replace(/[০-৯]/g,d=>String('০১২৩৪৫৬৭৮৯'.indexOf(d)));
  let language=getLanguage(),initialized=false,observer;
  const originals=new WeakMap(), originalAttrs=new WeakMap();
  function getLanguage(){try{return localStorage.getItem(KEY_UI)==='bn'?'bn':'en'}catch{return 'en'}}
  function englishSource(s){
    // Some older widgets emit Bengali as their default. Only known interface strings are reversed.
    const pairs={'আজকের ভিজিটর':"Today's visitors",'এই মাসের ভিজিটর':"This month's visitors",'বাংলাদেশ':'Bangladesh','আগে বিভাগ নির্বাচন করুন':'Select division first','আগে জেলা নির্বাচন করুন':'Select district first','বিভাগ নির্বাচন করুন':'Select division','জেলা নির্বাচন করুন':'Select district','উপজেলা নির্বাচন করুন':'Select upazila'};
    return pairs[s]??s;
  }
  function translated(s){
    const t=String(s??'').trim(),key=norm(t);let m;
    if(!t)return t;
    if(dict.has(key))return dict.get(key);
    const legacy=t.replace(/Outfit\s+Reload(?:\s+3\.0)?/gi,'Outfit Reload 3.0');if(legacy!==t&&dict.has(norm(legacy)))return dict.get(norm(legacy)).replace(/Outfit\s+Reload(?:\s+3\.0)?/gi,()=>brand());
    if(variants.has(key))return variants.get(key);
    if((m=t.match(/^(.*?)([.!?])$/))&&dict.has(norm(m[1])))return dict.get(norm(m[1]))+(m[2]==='.'?'।':m[2]);
    if((m=t.match(/^([\d,]+) (matching products?|products?|items?|selected|approved reviews?|items? in bag)$/i))){
      const suffix=m[2].toLowerCase();return bnDigits(m[1])+(suffix==='selected'?'টি নির্বাচিত':suffix.startsWith('matching')?'টি মিলে যাওয়া পণ্য':suffix.includes('review')?'টি অনুমোদিত রিভিউ':suffix.includes('bag')?'টি পণ্য ব্যাগে':'টি পণ্য');
    }
    if((m=t.match(/^Checkout selected\s*\((\d+)\)$/i)))return 'চেকআউট ('+bnDigits(m[1])+')';
    if((m=t.match(/^Open cart, (\d+) items?$/i)))return 'কার্ট খুলুন, '+bnDigits(m[1])+'টি পণ্য';
    if((m=t.match(/^In stock · (\d+) available$/i)))return 'স্টকে আছে · '+bnDigits(m[1])+'টি পাওয়া যাচ্ছে';
    if((m=t.match(/^Only (\d+) item\(s\) available\.$/i)))return 'মাত্র '+bnDigits(m[1])+'টি পণ্য স্টকে আছে।';
    if((m=t.match(/^Qty (\d+)$/i)))return 'পরিমাণ '+bnDigits(m[1]);
    if((m=t.match(/^(\d+)% OFF$/i)))return bnDigits(m[1])+'% ছাড়';
    if((m=t.match(/^(ENDS IN|FLASH SALE STARTS IN)\s+(.+)$/i)))return (m[1].toLowerCase()==='ends in'?'শেষ হবে ':'ফ্ল্যাশ সেল শুরু হবে ')+bnDigits(m[2].replace(/(\d+)d\b/,'$1 দিন'));
    if((m=t.match(/^(Inside Dhaka|Outside Dhaka)\s*·\s*(৳\s*[\d,.]+)$/i)))return translated(m[1])+' · '+m[2];
    if((m=t.match(/^Choose from (\d+) divisions of Bangladesh\.$/i)))return 'বাংলাদেশের '+bnDigits(m[1])+'টি বিভাগ থেকে নির্বাচন করুন।';
    if((m=t.match(/^Send (৳\s*[\d,.]+) via (bKash|Nagad) \(Send Money\) to this number:$/i)))return 'এই নম্বরে '+(m[2].toLowerCase()==='bkash'?'বিকাশ':'নগদ')+' থেকে Send Money করুন '+m[1]+':';
    if((m=t.match(/^You saved\s+(.+)$/i)))return 'আপনার সাশ্রয় '+m[1];
    if((m=t.match(/^🎉\s*You unlocked FREE delivery!$/i)))return '🎉 আপনি ফ্রি ডেলিভারি পেয়েছেন!';
    if((m=t.match(/^Add (৳\s*[\d,.]+) more to unlock FREE delivery \((৳[\d,.]+) minimum\)\.$/i)))return 'ফ্রি ডেলিভারি পেতে আরও '+m[1]+' পণ্য যোগ করুন (সর্বনিম্ন '+m[2]+')।';
    if((m=t.match(/^ALL BANGLADESH DELIVERY CHARGE FREE IF YOU BUY\s+(\d[\d,.]*)\s*৳\s*products$/i)))return m[1]+'৳-এর পণ্য কিনলে সারা বাংলাদেশে ফ্রি ডেলিভারি';
    if((m=t.match(/^Select (.+) for (checkout|this order)$/i)))return m[1]+' অর্ডারের জন্য নির্বাচন করুন';
    if((m=t.match(/^Go to slide (\d+)$/i)))return 'স্লাইড '+bnDigits(m[1])+' দেখুন';
    if((m=t.match(/^Photo (\d+) of (\d+)$/i)))return bnDigits(m[2])+'টির মধ্যে ছবি '+bnDigits(m[1]);
    if((m=t.match(/^Product image (\d+)$/i)))return 'পণ্যের ছবি '+bnDigits(m[1]);
    if(!t.includes(' · ')&&(m=t.match(/^(Order|Expires|Welcome back,) (.+)$/i)))return (m[1].toLowerCase()==='order'?'অর্ডার':m[1].toLowerCase()==='expires'?'মেয়াদ শেষ':'স্বাগতম,')+' '+m[2];
    if((m=t.match(/^Paid by (bKash|Nagad):\s*(.+)$/i)))return (m[1].toLowerCase()==='bkash'?'বিকাশে':'নগদে')+' পরিশোধ: '+m[2];
    if((m=t.match(/^Total payable on delivery:\s*(.+)$/i)))return 'ডেলিভারির সময় পরিশোধযোগ্য: '+m[1];
    if((m=t.match(/^Delivery charge paid by bKash:\s*(.+?)\s*·\s*Remaining COD:\s*(.+)$/i)))return 'বিকাশে ডেলিভারি চার্জ: '+m[1]+' · বাকি ক্যাশ অন ডেলিভারি: '+m[2];
    if((m=t.match(/^Save (৳\s*[\d,.]+) · ([\d,]+) points used$/i)))return 'সাশ্রয় '+m[1]+' · '+bnDigits(m[2])+' পয়েন্ট ব্যবহার হয়েছে';
    // Header/footer labels must remain correct after Admin replaces the brand name.
    const name=brand(),brandToken=t.replace(/Outfit\s+Reload(?:\s+3\.0)?/gi,'{brand}').replace(name,'{brand}');
    const brandLabels={'{brand} · secure checkout':'নিরাপদ চেকআউট · '+name,'order updates · {brand}':'অর্ডারের আপডেট · '+name,'order confirmed · {brand}':'অর্ডার নিশ্চিত · '+name,'{brand} · product details':name+' · পণ্যের বিস্তারিত','{brand} · curated menswear':name+' · বাছাইকৃত পুরুষদের ফ্যাশন','{brand} visitors':name+' ভিজিটর','{brand} · bangladesh':name+' · বাংলাদেশ','{brand} · men\'s fashion bangladesh':name+' · পুরুষদের ফ্যাশন বাংলাদেশ','{brand} · customer account':name+' · ক্রেতার অ্যাকাউন্ট','{brand} · order details':name+' · অর্ডারের বিস্তারিত','rewards · {brand}':'রিওয়ার্ড · '+name,'the {brand} edit':name+'-এর বাছাইকৃত পণ্য','your {brand} account':'আপনার '+name+' অ্যাকাউন্ট','{brand} · style journal':name+' · স্টাইল জার্নাল','the {brand} style journal':name+' স্টাইল জার্নাল','{brand} · checkout':name+' · চেকআউট'};
    const bkey=norm(brandToken);if(brandLabels[bkey])return brandLabels[bkey];
    if((m=brandToken.match(/^(©\s*\d{4})\s+\{brand\}(?:\s*·\s*BANGLADESH|\.\s*ALL RIGHTS RESERVED\.)$/i)))return m[1]+' '+name+(bkey.includes('bangladesh')?' · বাংলাদেশ':' · সর্বস্বত্ব সংরক্ষিত');
    if((m=t.match(/^(Measure .+?\.|Check the product’s size information before ordering\.)\s+(Exact measurements have not been supplied for this item\.)$/i)))return translated(m[1])+' '+translated(m[2]);
    if(t.includes(' · ')||t.includes(', ')){
      const sep=t.includes(' · ')?' · ':', ',parts=t.split(sep),values=parts.map(p=>dict.get(norm(p))??p);if(values.some((p,i)=>p!==parts[i]))return values.join(sep);
    }
    return t;
  }
  function textFor(raw,lang=language){
    const source=englishSource(String(raw??'').trim()),result=lang==='bn'?translated(source):source;
    const name=document.documentElement.dataset.storeBrand;
    return name?result.replace(/Outfit\s+Reload(?:\s+3\.0)?/gi,()=>name):result;
  }
  function translateText(node){
    const parent=node.parentElement;if(!parent||parent.closest(skip))return;
    const current=node.nodeValue||'';if(!current.trim())return;
    // Explicit bilingual option labels preserve the canonical location ID.
    const explicit=parent.dataset.orEn!=null&&parent.dataset.orBn!=null;
    if(explicit){if(parent.tagName==='OPTION'&&!parent.hasAttribute('value'))parent.value=parent.value;const next=language==='bn'?parent.dataset.orBn:parent.dataset.orEn;if(current!==next)node.nodeValue=next;return;}
    let state=originals.get(node);
    if(state&&current!==state.last&&state.last.replace(/Outfit\s+Reload(?:\s+3\.0)?/gi,()=>brand())===current){state.original=state.original.replace(/Outfit\s+Reload(?:\s+3\.0)?/gi,()=>brand());state.last=current;}
    if(!state||current!==state.last)state={original:current,last:current};
    const original=state.original,trim=original.trim();if(!trim)return;
    const value=textFor(trim),start=original.match(/^\s*/)?.[0]||'',end=original.match(/\s*$/)?.[0]||'',next=start+value+end;
    if(parent.tagName==='OPTION'&&!parent.hasAttribute('value')&&current!==next)parent.value=parent.value;
    state.last=next;originals.set(node,state);if(current!==next)node.nodeValue=next;
  }
  function translateElement(el){
    if(!el.closest||el.closest('[data-or-no-translate],script,style'))return;
    let attrs=originalAttrs.get(el);if(!attrs){attrs=new Map();originalAttrs.set(el,attrs)}
    for(const a of ATTRS){if(!el.hasAttribute(a))continue;const current=el.getAttribute(a);let state=attrs.get(a);if(!state||current!==state.last)state={original:current,last:current};const next=textFor(state.original);state.last=next;attrs.set(a,state);if(current!==next)el.setAttribute(a,next);}
  }
  function walk(root){if(!root)return;if(root.nodeType===3){translateText(root);return;}if(root.nodeType!==1)return;if(root.closest(skip)&&root.tagName!=='TEXTAREA')return;const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);let n;while((n=w.nextNode()))translateText(n);translateElement(root);root.querySelectorAll(ATTRS.map(a=>'['+a+']').join(',')).forEach(translateElement);}
  function updateButtons(){
    document.querySelectorAll('[data-or-language-toggle]').forEach(b=>{b.dataset.orNoTranslate='1';const next=language==='bn'?'English':'বাংলা';if(b.textContent!==next)b.textContent=next;const label=language==='bn'?'Switch to English':'বাংলা ভাষায় দেখুন';if(b.getAttribute('aria-label')!==label)b.setAttribute('aria-label',label);if(b.title!==label)b.title=label;});
    const row=document.querySelector('.ca-setting-static');if(row){row.dataset.orNoTranslate='1';row.textContent=language==='bn'?'ভাষা · বাংলা':'Language · English';}
  }
  function setLanguage(next){language=next==='bn'?'bn':'en';try{localStorage.setItem(KEY_UI,language)}catch{}document.documentElement.lang=language;walk(document.body);updateButtons();loadBengaliFont();document.dispatchEvent(new CustomEvent('or:languagechange',{detail:{language}}));}
  function loadBengaliFont(){if(language==='bn'&&!document.getElementById('or-bengali-font')){const link=document.createElement('link');link.id='or-bengali-font';link.rel='stylesheet';link.href='https://fonts.googleapis.com/css2?family=Noto+Sans+Bengali:wght@400;500;600;700&display=swap';document.head.append(link);}}
  function addToggle(){
    if(document.querySelector('[data-or-global-language]'))return;const b=document.createElement('button');b.type='button';b.className='or-language-toggle';b.dataset.orGlobalLanguage='1';b.dataset.orLanguageToggle='1';b.dataset.orNoTranslate='1';
    const host=document.querySelector('.site-header .header-actions,.or-product-header-actions')||document.querySelector('.ca-header,.top,.head,header:not(.or-checkout-header)');if(host){if(host.classList.contains('header-actions'))host.prepend(b);else host.append(b);}else document.body.append(b);
  }
  function style(){if(document.getElementById('or-language-style'))return;const s=document.createElement('style');s.id='or-language-style';s.textContent=`
   .or-language-toggle{display:inline-flex;align-items:center;justify-content:center;min-width:52px;height:34px;padding:0 9px;border:1px solid #d9d2ca;border-radius:8px;background:#fff;color:#30241d;font-family:inherit;font-size:12px;font-weight:700;line-height:1;cursor:pointer;white-space:nowrap;flex:none}
   .site-header .header-actions .or-language-toggle{margin-right:5px}.or-language-toggle:focus-visible,[data-or-language-toggle]:focus-visible{outline:2px solid #eb702b;outline-offset:3px}
   body>.or-language-toggle{position:fixed;top:10px;right:10px;z-index:30;box-shadow:0 2px 10px #0002}
   html[lang=bn] body:not(.admin-body),html[lang=bn] body:not(.admin-body) :is(button,input,textarea,select,h1,h2,h3,h4,.btn,.shop,.choice,.ca-primary){font-family:'Noto Sans Bengali','Kohinoor Bangla','Nirmala UI','DM Sans',sans-serif!important;letter-spacing:0!important}
   html[lang=en] [data-or-content-lang=bn],html[lang=bn] [data-or-content-lang=en]{display:none!important}
   @media(max-width:560px){.or-language-toggle{min-width:46px;height:32px;font-size:11px;padding:0 7px}.site-header .header-actions .or-language-toggle{margin-right:2px}.top .or-language-toggle,.ca-header .or-language-toggle{margin-left:4px}.or-product-header-actions{gap:5px!important}.top .back{font-size:11px;padding:8px 9px}.ca-header{gap:6px}.ca-header .ca-brand{min-width:0}.ca-header .ca-back{font-size:11px;white-space:normal;text-align:center}}
  `;document.head.appendChild(s);}
  function init(){
    if(initialized||!document.body)return;
    initialized=true;
    // Set the year before storing the original text for the language switcher.
    const year=new Date().getFullYear();
    document.querySelectorAll('[data-or-copyright]').forEach(label=>{
      const line=label.firstChild;
      if(line?.nodeType===3)line.nodeValue=line.nodeValue.replace(/^© \d{4}/,'© '+year);
    });
    document.documentElement.lang=language;style();addToggle();walk(document.body);updateButtons();loadBengaliFont();
    document.addEventListener('click',e=>{const button=e.target.closest?.('[data-or-language-toggle]');if(button){e.preventDefault();setLanguage(language==='bn'?'en':'bn');return;}const row=e.target.closest?.('.ca-settings-row');if(row?.querySelector('.ca-setting-static'))setLanguage(language==='bn'?'en':'bn');});
    const row=document.querySelector('.ca-setting-static')?.closest('.ca-settings-row');if(row){row.style.cursor='pointer';row.setAttribute('role','button');row.setAttribute('tabindex','0');row.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();setLanguage(language==='bn'?'en':'bn');}});}
    observer=new MutationObserver(records=>{
      for(const r of records){
        if(r.type==='characterData')translateText(r.target);
        else if(r.type==='attributes'){if(ATTRS.includes(r.attributeName))translateElement(r.target);else if(r.target.dataset.orEn!=null&&r.target.dataset.orBn!=null)walk(r.target);}
        else r.addedNodes.forEach(n=>{if(n.nodeType===1||n.nodeType===3)walk(n)});
      }
    });
    observer.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:[...ATTRS,'data-or-en','data-or-bn']});
  }
  window.ORLanguage={get:()=>language,set:setLanguage,t:(en,bn)=>language==='bn'?(bn??textFor(en,'bn')):en,translate:(s,lang)=>textFor(s,lang),refresh:()=>walk(document.body)};
  if(document.body)init();else document.addEventListener('DOMContentLoaded',init,{once:true});
})();

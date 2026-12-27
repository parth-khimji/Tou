'use strict';

const WORDS = {
  brand: ['Oman Journeys', 'رحلات عُمان'],
  skip: ['Skip to content', 'انتقل إلى المحتوى'],
  navDestinations: ['Destinations', 'الوجهات'],
  navTours: ['Tours & activities', 'الجولات والأنشطة'],
  navGallery: ['Gallery', 'معرض الصور'],
  navPlan: ['Plan your trip', 'خطط لرحلتك'],
  navBook: ['Find your journey', 'اكتشف رحلتك'],
  menu: ['Toggle navigation menu', 'فتح أو إغلاق قائمة التنقل'],
  language: ['العربية', 'English'],
  languageLabel: ['Switch to Arabic', 'التبديل إلى الإنجليزية'],
  currencyLabel: ['Choose currency', 'اختر العملة'],
  home: ['Oman Journeys home', 'الصفحة الرئيسية لرحلات عُمان'],
  heroEyebrow: ['Discover the beauty of Oman', 'اكتشف جمال عُمان'],
  heroTitle1: ['Where every journey', 'حيث تصبح كل رحلة'],
  heroTitle2: ['becomes a story.', 'حكاية لا تُنسى.'],
  heroText: ['From the silence of golden dunes to the colours of the sea, discover an Oman that stays with you long after you return home.', 'من سكون الكثبان الذهبية إلى ألوان البحر، اكتشف عُمان التي تبقى في ذاكرتك طويلًا بعد عودتك إلى ديارك.'],
  exploreTours: ['Explore our tours', 'استكشف جولاتنا'],
  watchDestinations: ['Discover the destinations', 'تعرّف على الوجهات'],
  scroll: ['Scroll to discover', 'مرّر لاكتشاف المزيد'],
  finderTitle: ['Your next adventure starts here', 'مغامرتك القادمة تبدأ هنا'],
  destination: ['Destination', 'الوجهة'],
  allDestinations: ['All destinations', 'جميع الوجهات'],
  activity: ['Activity type', 'نوع النشاط'],
  allActivities: ['All activities', 'جميع الأنشطة'],
  adventure: ['Adventure', 'مغامرات'],
  nature: ['Nature', 'طبيعة'],
  culture: ['Culture & relaxation', 'ثقافة واسترخاء'],
  travelDate: ['Travel date', 'تاريخ الرحلة'],
  findTours: ['Find tours', 'ابحث عن جولات'],
  introEyebrow: ['Three landscapes. One unforgettable country.', 'ثلاث وجهات. بلد واحد لا يُنسى.'],
  destTitle1: ['A different side of', 'اكتشف وجهًا مختلفًا'],
  destTitle2: ['extraordinary.', 'من الجمال الاستثنائي.'],
  destText: ['Wake to the desert sun, dive into turquoise waters, or wander through the green south. Choose the Oman you want to experience.', 'استقبل شروق شمس الصحراء، أو اغمر نفسك في المياه الفيروزية، أو تجوّل في الجنوب الأخضر. اختر عُمان التي ترغب في اكتشافها.'],
  explore: ['Explore destination', 'استكشف الوجهة'],
  toursEyebrow: ['Made for curious travellers', 'صُممت للمسافرين الفضوليين'],
  toursTitle1: ['Experiences worth', 'تجارب تستحق'],
  toursTitle2: ['travelling for.', 'أن تسافر من أجلها.'],
  toursText: ['Thoughtfully guided experiences, from a few hours away to a night under the stars.', 'تجارب برفقة مرشدين، من رحلة لبضع ساعات إلى ليلة تحت النجوم.'],
  searchTours: ['Search tours and activities', 'ابحث عن الجولات والأنشطة'],
  sortLabel: ['Sort tours', 'ترتيب الجولات'],
  sortFeatured: ['Featured experiences', 'التجارب المميزة'],
  sortLow: ['Price: low to high', 'السعر: من الأقل إلى الأعلى'],
  sortHigh: ['Price: high to low', 'السعر: من الأعلى إلى الأقل'],
  savedOnly: ['Saved tours', 'الجولات المحفوظة'],
  save: ['Save tour', 'حفظ الجولة'],
  unsave: ['Remove from saved tours', 'إزالة من الجولات المحفوظة'],
  perPerson: ['per person', 'للشخص'],
  viewDetails: ['View details', 'عرض التفاصيل'],
  bookNow: ['Book now', 'احجز الآن'],
  noTours: ['No tours match your selection.', 'لا توجد جولات تطابق اختياراتك.'],
  noToursText: ['Try another destination or clear your filters to see all experiences.', 'جرّب وجهة أخرى أو امسح عوامل التصفية لعرض جميع التجارب.'],
  clearFilters: ['Clear filters', 'مسح عوامل التصفية'],
  results: ['{n} experiences', 'عدد التجارب: {n}'],
  galleryEyebrow: ['A glimpse of Oman', 'لمحة من عُمان'],
  galleryTitle1: ['Scenes that speak', 'مشاهد تتحدث'],
  galleryTitle2: ['for themselves.', 'عن نفسها.'],
  galleryText: ['Take a closer look at the places waiting for you.', 'ألقِ نظرة أقرب على الأماكن التي تنتظرك.'],
  openPhoto: ['Open photograph', 'فتح الصورة'],
  previous: ['Previous', 'السابق'],
  next: ['Next', 'التالي'],
  close: ['Close', 'إغلاق'],
  pause: ['Pause slideshow', 'إيقاف عرض الصور'],
  play: ['Play slideshow', 'تشغيل عرض الصور'],
  showSlide: ['Show destination', 'عرض الوجهة'],
  planEyebrow: ['Travel with ease', 'سافر بكل سهولة'],
  planTitle1: ['Less planning.', 'تخطيط أقل.'],
  planTitle2: ['More discovering.', 'اكتشاف أكثر.'],
  step1: ['Choose your experience', 'اختر تجربتك'],
  step1Text: ['Explore our destinations and find the tour that suits your pace and interests.', 'استكشف وجهاتنا واختر الجولة التي تناسب اهتماماتك ووتيرتك.'],
  step2: ['Send your booking request', 'أرسل طلب الحجز'],
  step2Text: ['Select your date and group size, then share your contact details. You will receive a booking reference immediately.', 'اختر التاريخ وعدد المشاركين، ثم أدخل بيانات التواصل. ستحصل على رقم مرجعي للحجز فورًا.'],
  step3: ['We confirm your journey', 'نؤكد رحلتك'],
  step3Text: ['Our team will contact you to confirm availability and meeting details. Pay on arrival after your booking is confirmed.', 'سيتواصل معك فريقنا لتأكيد التوفر وتفاصيل اللقاء. ادفع عند الوصول بعد تأكيد حجزك.'],
  faqTitle: ['Before you go', 'قبل أن تنطلق'],
  faq1: ['When is my booking confirmed?', 'متى يتم تأكيد حجزي؟'],
  faq1a: ['Your submission is a booking request. Our team contacts you by email or phone to confirm availability. Keep your booking reference for any questions.', 'طلبك هو طلب حجز. يتواصل معك فريقنا عبر البريد الإلكتروني أو الهاتف لتأكيد التوفر. احتفظ بالرقم المرجعي للحجز عند الاستفسار.'],
  faq2: ['How do I pay?', 'كيف أدفع؟'],
  faq2a: ['No online payment is collected. Pay on arrival once our team has confirmed your booking. All prices are per person.', 'لا يتم تحصيل أي دفع عبر الإنترنت. ادفع عند الوصول بعد أن يؤكد فريقنا حجزك. جميع الأسعار للشخص الواحد.'],
  faq3: ['What should I bring?', 'ماذا أحضر معي؟'],
  faq3a: ['Bring comfortable clothing, sun protection and a reusable water bottle. For island trips, bring swimwear and a towel. Mention any accessibility needs or dietary requirements in your booking notes.', 'أحضر ملابس مريحة وواقيًا من الشمس وزجاجة مياه قابلة لإعادة الاستخدام. أحضر ملابس السباحة ومنشفة لرحلات الجزر. اذكر أي احتياجات تتعلق بإمكانية الوصول أو النظام الغذائي في ملاحظات الحجز.'],
  faq4: ['Can I change or cancel my trip?', 'هل يمكنني تغيير رحلتي أو إلغاؤها؟'],
  faq4a: ['When our team contacts you, let them know about any changes and quote your booking reference. Island trips depend on sea and weather conditions; we will contact you if a trip needs to be rescheduled.', 'عندما يتواصل معك فريقنا، أخبرهم بأي تغييرات واذكر الرقم المرجعي لحجزك. تعتمد رحلات الجزر على حالة البحر والطقس، وسنتواصل معك إذا لزم تغيير موعد الرحلة.'],
  ctaTitle: ['Oman is calling.', 'عُمان تناديك.'],
  ctaText: ['Your next great memory is closer than you think.', 'ذكرياتك الجميلة القادمة أقرب مما تتخيل.'],
  footerText: ['Desert, sea and the green south. Discover Oman at your own pace.', 'الصحراء والبحر والجنوب الأخضر. اكتشف عُمان على مهل.'],
  adminPortal: ['Admin portal', 'بوابة الإدارة'],
  photoCredits: ['Photo credits', 'حقوق الصور'],
  privacy: ['Privacy', 'الخصوصية'],
  privacyText: ['We store your name, email address, phone number and booking details to arrange your tour and contact you about it. Only authorised administrators can access these records. To request a correction or deletion, contact our team through your booking correspondence.', 'نحفظ اسمك وبريدك الإلكتروني ورقم هاتفك وتفاصيل حجزك لتنظيم جولتك والتواصل معك بشأنها. لا يمكن الوصول إلى هذه السجلات إلا للمسؤولين المصرح لهم. لطلب تصحيح بياناتك أو حذفها، تواصل مع فريقنا من خلال مراسلات حجزك.'],
  rights: ['All rights reserved.', 'جميع الحقوق محفوظة.'],
  backTop: ['Back to top', 'العودة إلى الأعلى'],
  included: ['What’s included', 'ما الذي تتضمنه الجولة'],
  meeting: ['Meeting point', 'نقطة الالتقاء'],
  duration: ['Duration', 'المدة'],
  difficulty: ['Activity level', 'مستوى النشاط'],
  groupSize: ['Maximum group size', 'الحد الأقصى للمجموعة'],
  seasonal: ['Landscapes and wildlife vary by season. Our team will share final meeting details when confirming your booking.', 'تختلف المناظر الطبيعية والحياة البرية باختلاف الموسم. سيشاركك فريقنا تفاصيل اللقاء النهائية عند تأكيد الحجز.'],
  bookingTitle: ['Make it your journey', 'اجعلها رحلتك'],
  bookingSubtitle: ['Request your place. No payment is needed today.', 'اطلب مكانك. لا يلزم الدفع اليوم.'],
  chooseTour: ['Choose a tour', 'اختر جولة'],
  guests: ['Guests', 'عدد الضيوف'],
  fullName: ['Full name', 'الاسم الكامل'],
  email: ['Email address', 'البريد الإلكتروني'],
  phone: ['Phone number', 'رقم الهاتف'],
  notes: ['Special requests (optional)', 'طلبات خاصة (اختياري)'],
  notesPlaceholder: ['Tell us about any accessibility needs, dietary requirements or other requests.', 'أخبرنا عن أي احتياجات تتعلق بإمكانية الوصول أو النظام الغذائي أو طلبات أخرى.'],
  namePlaceholder: ['Your full name', 'اسمك الكامل'],
  consent: ['I agree to the use of my contact details to arrange this booking.', 'أوافق على استخدام بيانات التواصل الخاصة بي لتنظيم هذا الحجز.'],
  total: ['Total', 'المجموع'],
  submitBooking: ['Request booking', 'إرسال طلب الحجز'],
  submitting: ['Sending your request…', 'جارٍ إرسال طلبك…'],
  payArrival: ['Pay on arrival after confirmation', 'الدفع عند الوصول بعد التأكيد'],
  successTitle: ['Your journey is one step closer.', 'أصبحت رحلتك أقرب بخطوة.'],
  successText: ['We have received your booking request. Our team will contact you to confirm availability.', 'استلمنا طلب حجزك. سيتواصل معك فريقنا لتأكيد التوفر.'],
  reference: ['Booking reference', 'الرقم المرجعي للحجز'],
  copy: ['Copy reference', 'نسخ الرقم المرجعي'],
  copied: ['Booking reference copied.', 'تم نسخ الرقم المرجعي للحجز.'],
  copyFailed: ['Could not copy automatically. Please select and copy the reference.', 'تعذر النسخ تلقائيًا. يرجى تحديد الرقم المرجعي ونسخه.'],
  done: ['Continue exploring', 'متابعة الاستكشاف'],
  addCalendar: ['Add to calendar', 'إضافة إلى التقويم'],
  decrease: ['Decrease guests', 'تقليل عدد الضيوف'],
  increase: ['Increase guests', 'زيادة عدد الضيوف'],
  pending: ['Pending', 'قيد الانتظار'],
  confirmed: ['Confirmed', 'مؤكد'],
  completed: ['Completed', 'مكتمل'],
  cancelled: ['Cancelled', 'ملغى'],
  status: ['Status', 'الحالة'],
  loading: ['Loading…', 'جارٍ التحميل…'],
  retry: ['Try again', 'حاول مرة أخرى'],
  network_error: ['Unable to connect. Please check your connection and try again.', 'تعذر الاتصال. يرجى التحقق من اتصالك والمحاولة مرة أخرى.'],
  server_error: ['Something went wrong. Please try again.', 'حدث خطأ ما. يرجى المحاولة مرة أخرى.'],
  invalid_request: ['The request could not be processed. Please check your details.', 'تعذرت معالجة الطلب. يرجى التحقق من بياناتك.'],
  invalid_tour: ['Please choose an available tour.', 'يرجى اختيار جولة متاحة.'],
  invalid_name: ['Enter your full name (2–100 characters).', 'أدخل اسمك الكامل (من حرفين إلى ١٠٠ حرف).'],
  invalid_email: ['Enter a valid email address.', 'أدخل بريدًا إلكترونيًا صالحًا.'],
  invalid_phone: ['Enter a valid phone number with 7–15 digits, using Western numerals.', 'أدخل رقم هاتف صالحًا من ٧ إلى ١٥ رقمًا باستخدام الأرقام الغربية.'],
  invalid_date: ['Choose a date from tomorrow up to two years ahead.', 'اختر تاريخًا يبدأ من الغد وحتى سنتين قادمتين.'],
  invalid_guests: ['Choose a valid number of guests for this tour.', 'اختر عددًا صالحًا من الضيوف لهذه الجولة.'],
  invalid_notes: ['Special requests must be 1,000 characters or fewer.', 'يجب ألا تتجاوز الطلبات الخاصة ١٠٠٠ حرف.'],
  invalid_consent: ['Please agree to the use of your contact details.', 'يرجى الموافقة على استخدام بيانات التواصل الخاصة بك.'],
  rate_limited: ['Too many attempts. Please wait and try again later.', 'محاولات كثيرة جدًا. يرجى الانتظار والمحاولة لاحقًا.'],
  duplicate_request: ['This request was already submitted. Close this window and start a new booking.', 'تم إرسال هذا الطلب مسبقًا. أغلق هذه النافذة وابدأ حجزًا جديدًا.'],
  invalid_login: ['Incorrect username or password.', 'اسم المستخدم أو كلمة المرور غير صحيحة.'],
  unauthorized: ['Please sign in to continue.', 'يرجى تسجيل الدخول للمتابعة.'],
  forbidden: ['This request was not allowed. Refresh the page and try again.', 'لم يُسمح بهذا الطلب. حدّث الصفحة وحاول مرة أخرى.'],
  not_found: ['The requested item was not found.', 'لم يتم العثور على العنصر المطلوب.'],
  invalid_status: ['Choose a valid booking status.', 'اختر حالة حجز صالحة.'],
  invalid_current_password: ['Your current password is incorrect.', 'كلمة المرور الحالية غير صحيحة.'],
  invalid_new_password: ['Your new password must contain 12–128 characters.', 'يجب أن تتكون كلمة المرور الجديدة من ١٢ إلى ١٢٨ حرفًا.'],
  adminTitle: ['Booking management', 'إدارة الحجوزات'],
  loginEyebrow: ['Oman Journeys administration', 'إدارة رحلات عُمان'],
  loginTitle: ['Welcome back.', 'مرحبًا بعودتك.'],
  loginText: ['Sign in to manage your guests and their journeys.', 'سجّل الدخول لإدارة ضيوفك ورحلاتهم.'],
  username: ['Username', 'اسم المستخدم'],
  password: ['Password', 'كلمة المرور'],
  signIn: ['Sign in', 'تسجيل الدخول'],
  signingIn: ['Signing in…', 'جارٍ تسجيل الدخول…'],
  signOut: ['Sign out', 'تسجيل الخروج'],
  showPassword: ['Show password', 'إظهار كلمة المرور'],
  hidePassword: ['Hide password', 'إخفاء كلمة المرور'],
  backSite: ['Back to website', 'العودة إلى الموقع'],
  dashboardText: ['View and manage every guest’s booking in one place.', 'اعرض حجوزات جميع الضيوف وأدرها من مكان واحد.'],
  totalBookings: ['Total bookings', 'إجمالي الحجوزات'],
  pendingBookings: ['Awaiting confirmation', 'بانتظار التأكيد'],
  activeGuests: ['Active guests', 'الضيوف النشطون'],
  bookingValue: ['Active booking value', 'قيمة الحجوزات النشطة'],
  bookings: ['Bookings', 'الحجوزات'],
  searchBookings: ['Search name, contact, tour or reference', 'ابحث بالاسم أو بيانات التواصل أو الجولة أو المرجع'],
  allStatuses: ['All statuses', 'جميع الحالات'],
  refresh: ['Refresh', 'تحديث'],
  exportCsv: ['Export CSV', 'تصدير CSV'],
  customer: ['Customer', 'العميل'],
  tour: ['Tour', 'الجولة'],
  actions: ['Details', 'التفاصيل'],
  noBookings: ['No bookings yet', 'لا توجد حجوزات بعد'],
  noBookingsText: ['New booking requests will appear here when guests submit them.', 'ستظهر طلبات الحجز الجديدة هنا عندما يرسلها الضيوف.'],
  noMatches: ['No matching bookings', 'لا توجد حجوزات مطابقة'],
  noMatchesText: ['Change your search or clear the filters.', 'غيّر البحث أو امسح عوامل التصفية.'],
  bookingDetails: ['Booking details', 'تفاصيل الحجز'],
  createdAt: ['Requested on', 'تاريخ الطلب'],
  updatedAt: ['Last updated', 'آخر تحديث'],
  payment: ['Payment', 'الدفع'],
  preferredLanguage: ['Preferred language', 'اللغة المفضلة'],
  none: ['None', 'لا يوجد'],
  statusUpdated: ['Booking status updated.', 'تم تحديث حالة الحجز.'],
  changePassword: ['Change password', 'تغيير كلمة المرور'],
  currentPassword: ['Current password', 'كلمة المرور الحالية'],
  newPassword: ['New password', 'كلمة المرور الجديدة'],
  passwordHelp: ['Use at least 12 characters. You will need to sign in again after changing your password.', 'استخدم ١٢ حرفًا على الأقل. ستحتاج إلى تسجيل الدخول مجددًا بعد تغيير كلمة المرور.'],
  passwordChanged: ['Password changed. Sign in with your new password.', 'تم تغيير كلمة المرور. سجّل الدخول بكلمة المرور الجديدة.'],
  signedInAs: ['Signed in as', 'تم تسجيل الدخول باسم'],
  showing: ['Showing {n} of {total} bookings', 'عرض {n} من أصل {total} حجوزات'],
  page: ['Page {n} of {total}', 'الصفحة {n} من {total}'],
  creditsText: ['Photographs are from Wikimedia Commons and have been resized for this website. Each photograph remains under the license listed below.', 'الصور مأخوذة من ويكيميديا كومنز وتم تغيير أبعادها لتناسب هذا الموقع. تخضع كل صورة للترخيص المذكور أدناه.'],
  english: ['English', 'الإنجليزية'],
  arabic: ['Arabic', 'العربية'],
  exchange: ['Currency conversion: 1 OMR = 2.6008 USD', 'تحويل العملات: ١ ريال عُماني = ٢٫٦٠٠٨ دولار أمريكي'],
  marquee1: ['Golden dunes', 'كثبان ذهبية'],
  marquee2: ['Turquoise islands', 'جزر فيروزية'],
  marquee3: ['Green valleys', 'أودية خضراء'],
  marquee4: ['Omani hospitality', 'ضيافة عُمانية'],
  heroLocation: ['Sultanate of Oman', 'سلطنة عُمان'],
  mainNav: ['Main navigation', 'التنقل الرئيسي'],
  savedToast: ['Tour saved.', 'تم حفظ الجولة.'],
  removedToast: ['Tour removed from saved tours.', 'تمت إزالة الجولة من الجولات المحفوظة.'],
  pageTitle: ['Oman Journeys | Desert, islands and the green south', 'رحلات عُمان | الصحراء والجزر والجنوب الأخضر'],
  adminPageTitle: ['Booking management | Oman Journeys', 'إدارة الحجوزات | رحلات عُمان'],
  filterDate: ['Filter by travel date', 'تصفية حسب تاريخ الرحلة'],
  statusFor: ['Status for booking', 'حالة الحجز'],
  closeDialog: ['Close dialog', 'إغلاق النافذة'],
  loadCatalogError: ['The tours could not be loaded. Please try again.', 'تعذر تحميل الجولات. يرجى المحاولة مرة أخرى.']
};

const RATE = 2.6008;
const preferences = (() => {
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem('oman-preferences') || '{}') || {}; } catch {}
  return {
    lang: saved.lang === 'ar' ? 'ar' : 'en',
    currency: saved.currency === 'USD' ? 'USD' : 'OMR'
  };
})();

function t(key, vars = {}) {
  const pair = WORDS[key];
  let value = pair ? pair[preferences.lang === 'ar' ? 1 : 0] : key;
  for (const [k, v] of Object.entries(vars)) value = value.replaceAll('{' + k + '}', typeof v === 'number' ? num(v) : String(v));
  return value;
}
function local(pair) { return Array.isArray(pair) ? pair[preferences.lang === 'ar' ? 1 : 0] : (pair || ''); }
function num(n) { return new Intl.NumberFormat(preferences.lang === 'ar' ? 'ar-OM' : 'en-US').format(n); }
function money(omr) {
  const usd = preferences.currency === 'USD';
  const value = usd ? omr * RATE : omr;
  const formatted = new Intl.NumberFormat(preferences.lang === 'ar' ? 'ar-OM' : 'en-US', {
    minimumFractionDigits: usd ? 2 : (Number.isInteger(value) ? 0 : 3),
    maximumFractionDigits: usd ? 2 : 3
  }).format(value);
  if (preferences.lang === 'ar') return formatted + '\u00a0' + (usd ? 'دولار' : 'ر.ع.');
  return (usd ? 'USD ' : 'OMR ') + formatted;
}
function formatDate(date) {
  if (!date) return '';
  return new Intl.DateTimeFormat(preferences.lang === 'ar' ? 'ar-OM' : 'en-GB', {
    day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC'
  }).format(new Date(date.slice(0, 10) + 'T00:00:00Z'));
}
function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[c]);
}
function savePreferences() {
  try { localStorage.setItem('oman-preferences', JSON.stringify(preferences)); } catch {}
}
function applyLanguage() {
  document.documentElement.lang = preferences.lang;
  document.documentElement.dir = preferences.lang === 'ar' ? 'rtl' : 'ltr';
  document.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); });
  for (const attr of ['placeholder', 'aria-label', 'alt', 'title']) {
    document.querySelectorAll(`[data-i18n-${attr}]`).forEach(el => {
      el.setAttribute(attr, t(el.getAttribute(`data-i18n-${attr}`)));
    });
  }
  document.querySelectorAll('[data-currency]').forEach(el => {
    const active = el.dataset.currency === preferences.currency;
    el.classList.toggle('active', active);
    el.setAttribute('aria-pressed', String(active));
  });
  document.querySelectorAll('[data-language]').forEach(el => {
    el.textContent = t('language');
    el.setAttribute('aria-label', t('languageLabel'));
    el.setAttribute('lang', preferences.lang === 'ar' ? 'en' : 'ar');
  });
  document.title = t(document.body.dataset.page === 'admin' ? 'adminPageTitle' : 'pageTitle');
}
function initPreferences(onChange) {
  document.addEventListener('click', e => {
    const currency = e.target.closest('[data-currency]');
    const language = e.target.closest('[data-language]');
    if (currency) preferences.currency = currency.dataset.currency;
    else if (language) preferences.lang = preferences.lang === 'en' ? 'ar' : 'en';
    else return;
    savePreferences();
    applyLanguage();
    onChange();
  });
  window.addEventListener('storage', e => {
    if (e.key !== 'oman-preferences') return;
    try {
      const p = JSON.parse(e.newValue || '{}');
      preferences.lang = p.lang === 'ar' ? 'ar' : 'en';
      preferences.currency = p.currency === 'USD' ? 'USD' : 'OMR';
      applyLanguage();
      onChange();
    } catch {}
  });
  applyLanguage();
}
async function api(path, options = {}) {
  let response;
  try {
    response = await fetch(path, {
      credentials: 'same-origin',
      ...options,
      headers: {
        'X-Requested-With': 'OmanJourneys',
        ...(options.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(options.headers || {})
      },
      ...(options.body !== undefined ? { body: JSON.stringify(options.body) } : {})
    });
  } catch {
    const error = new Error('network_error');
    error.code = 'network_error';
    throw error;
  }
  let data;
  try { data = await response.json(); } catch { data = {}; }
  if (!response.ok) {
    const error = new Error(data.error || 'server_error');
    error.code = WORDS[data.error] ? data.error : 'server_error';
    error.status = response.status;
    throw error;
  }
  return data;
}
let toastTimer;
function toast(key) {
  let el = document.getElementById('toast');
  if (!el) {
    el = document.createElement('div');
    el.id = 'toast';
    el.className = 'toast';
    el.setAttribute('role', 'status');
    el.setAttribute('aria-live', 'polite');
  }
  const activeDialog = [...document.querySelectorAll('dialog[open]')].pop();
  (activeDialog || document.body).appendChild(el);
  el.dataset.key = key;
  el.textContent = t(key);
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 3500);
}
function refreshToast() {
  const el = document.getElementById('toast');
  if (el && el.dataset.key) el.textContent = t(el.dataset.key);
}
function imageFallback(img) {
  if (img.dataset.fallback === '2') return;
  if (!img.dataset.fallback) {
    img.dataset.fallback = '1';
    const alternate = img.dataset.alternate;
    if (alternate && !img.src.endsWith(alternate)) {
      img.src = alternate;
      return;
    }
  }
  img.dataset.fallback = '2';
  img.src = '/images/fallback.svg';
}
document.addEventListener('error', e => {
  if (e.target instanceof HTMLImageElement) imageFallback(e.target);
}, true);
function checkImages() {
  document.querySelectorAll('img').forEach(img => {
    if (img.complete && img.naturalWidth === 0 && img.getAttribute('src')) imageFallback(img);
  });
}
window.addEventListener('load', checkImages);

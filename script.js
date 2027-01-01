const STORAGE_KEY = 'tradeup_ads';

let currentUserId = null;
let adsData = [];

const ADS_PAGE_SIZE = 20;

let firebaseAdsLoaded = [];
let activeCategoryFilter = 'all';
let activeSearchQuery = '';
let activeCityFilter = '';
let minimumPriceFilter = null;
let maximumPriceFilter = null;
let refreshAdCategoryFields = () => {};
let visibleAdsCount = ADS_PAGE_SIZE;
let filteredAdsCount = 0;

function isLocalDevelopment() {
    return window.location.protocol === 'file:'
        || ['localhost', '127.0.0.1'].includes(window.location.hostname);
}

const CATEGORY_LABELS = {
    cars: 'רכבים',
    motorcycles: 'אופנועים',
    scooters: 'קטנועים',
    atv: 'טרקטורונים',
    boats: 'סירות',
    'car-parts': 'חלקי חילוף',
    'realestate-sell': 'נדל״ן למכירה',
    'realestate-rent': 'נדל״ן להשכרה',
    'realestate-commercial': 'נדל״ן מסחרי',
    commercial: 'נדל״ן מסחרי',
    appliances: 'מוצרי חשמל',
    electronics: 'אלקטרוניקה',
    phones: 'טלפונים',
    furniture: 'ריהוט',
    fashion: 'אופנה',
    pets: 'בעלי חיים',
    sports: 'ספורט',
    tools: 'כלי עבודה',
    games: 'משחקים',
    jobs: 'דרושים',
    services: 'שירותים',
    lessons: 'לימודים',
    business: 'עסקים',
    other: 'שונות',
    secondhand: 'יד שנייה'
};

function getCategoryLabel(category) {
    return CATEGORY_LABELS[category] || 'קטגוריה אחרת';
}

function getAdTimestamp(ad) {
    const value = ad.createdAt;

    if (value && typeof value.toDate === 'function') {
        const timestamp = value.toDate().getTime();
        return Number.isFinite(timestamp) ? timestamp : null;
    }

    if (value instanceof Date) {
        return Number.isFinite(value.getTime()) ? value.getTime() : null;
    }
    if (typeof value === 'number') return Number.isFinite(value) ? value : null;
    if (typeof value === 'string') {
        const parsed = Date.parse(value);
        return Number.isNaN(parsed) ? null : parsed;
    }

    return null;
}

function sortAdsByDate(ads) {
    return [...ads].sort((a, b) => {
        const timeA = getAdTimestamp(a);
        const timeB = getAdTimestamp(b);

        if (timeA !== null && timeB !== null && timeA !== timeB) {
            return timeB - timeA;
        }
        if (timeA !== null) return -1;
        if (timeB !== null) return 1;

        return String(b.id || '').localeCompare(String(a.id || ''));
    });
}

function getAdPriceValue(ad) {
    if (typeof ad.priceNumber === 'number' && Number.isFinite(ad.priceNumber)) {
        return ad.priceNumber;
    }

    const parsed = Number(cleanNumber(ad.price));
    return Number.isFinite(parsed) ? parsed : null;
}

function formatAdPrice(ad) {
    const price = formatPrice(ad.priceNumber ?? ad.price);
    return ad.category === 'realestate-rent' ? `${price} / חודש` : price;
}

function initAdCategoryFields() {
    const category = document.getElementById('ad-category');
    const subcategory = document.getElementById('ad-subcategory');
    const subWrapper = document.getElementById('subcategory-wrapper');
    if (!category || !subcategory || !subWrapper) return () => {};

    const groups = document.querySelectorAll('[data-field]');
    const isCreateForm = Boolean(document.getElementById('new-ad-form'));
    const subcategories = {
        cars: ['פרטיות', 'משפחתיות', 'יוקרה', 'חשמליות', 'מסחריות'],
        motorcycles: ['כביש', 'שטח', 'ספורט', 'תיור'],
        scooters: ['קטנועים עירוניים', 'קטנועים גדולים'],
        atv: ['טרקטורונים', 'רייזרים', 'UTV', 'שטח'],
        boats: ['סירות', 'אופנועי ים', 'יאכטות'],
        'car-parts': ['חלפים', 'צמיגים', 'אביזרים'],
        'realestate-sell': ['דירות', 'בתים', 'מגרשים'],
        'realestate-rent': ['דירות', 'בתים', 'יחידות דיור'],
        commercial: ['משרדים', 'חנויות', 'מחסנים'],
        electronics: ['מחשבים', 'מסכים', 'ציוד אלקטרוני'],
        appliances: ['מקררים', 'מכונות כביסה', 'מזגנים', 'תנורים'],
        secondhand: ['מוצרי בית', 'צעצועים', 'אחר'],
        phones: ['טלפונים', 'טאבלטים', 'אביזרים'],
        furniture: ['סלון', 'חדר שינה', 'מטבח', 'גינה'],
        fashion: ['בגדים', 'נעליים', 'תיקים'],
        pets: ['כלבים', 'חתולים', 'ארנבות', 'ציפורים', 'דגים', 'זוחלים', 'מכרסמים', 'סוסים', 'כלובים וציוד', 'אחר'],
        sports: ['כושר', 'אופניים', 'ציוד ספורט'],
        tools: ['כלי עבודה', 'ציוד מקצועי'],
        games: ['משחקי מחשב', 'קונסולות', 'אספנות'],
        jobs: ['מכירות', 'מחשבים', 'ניהול', 'שירות'],
        services: ['חשמלאי', 'אינסטלטור', 'הובלות', 'ניקיון'],
        lessons: ['לימודים', 'מוזיקה', 'שפות', 'נהיגה'],
        business: ['עסק למכירה', 'ציוד עסקי', 'שותפות']
    };
    const fieldMap = {
        cars: ['vehicle', 'manufacturer', 'model', 'car-km', 'engine', 'license'],
        motorcycles: ['vehicle', 'manufacturer', 'model', 'car-km', 'engine', 'license'],
        scooters: ['vehicle', 'manufacturer', 'model', 'car-km', 'engine', 'license'],
        atv: ['vehicle', 'manufacturer', 'model', 'engine', 'atv-hours', 'atv-drive', 'license'],
        boats: ['vehicle', 'manufacturer', 'model', 'engine'],
        'car-parts': ['model', 'condition'],
        'realestate-sell': ['realestate'],
        'realestate-rent': ['realestate'],
        commercial: ['realestate'],
        electronics: ['electronics', 'model', 'condition'],
        appliances: ['electronics', 'model', 'condition'],
        secondhand: ['model', 'condition'],
        phones: ['electronics', 'model', 'condition'],
        furniture: ['furniture', 'condition'],
        fashion: ['model', 'condition'],
        pets: ['pets'],
        sports: ['model', 'condition'],
        tools: ['model', 'condition'],
        games: ['model', 'condition'],
        other: ['model', 'condition'],
        jobs: ['jobs']
    };

    function updateFields() {
        const selected = category.value;
        const visibleFields = fieldMap[selected] || [];

        groups.forEach(group => {
            const visible = visibleFields.includes(group.dataset.field);
            if (group.dataset.field === 'license') {
    console.log('License field:', selected, visible);
}
            group.classList.toggle('hidden-field', !visible);

            group.querySelectorAll('input, select, textarea').forEach(input => {
                if (!visible) input.value = '';
                const requiredFor = (input.dataset.requiredFor || '')
                    .split(/\s+/)
                    .filter(Boolean);
                input.required = isCreateForm
                    && visible
                    && requiredFor.includes(selected);
            });
        });

        const priceLabel = document.getElementById('ad-price-label');
        if (priceLabel) {
            priceLabel.textContent = selected === 'realestate-rent'
                ? 'שכר דירה חודשי (₪) *'
                : 'מחיר (₪) *';
        }

        subcategory.replaceChildren(new Option('בחר תת־קטגוריה', ''));
        const choices = subcategories[selected] || [];
        choices.forEach(item => subcategory.add(new Option(item, item)));
        subWrapper.classList.toggle('hidden-field', choices.length === 0);
    }

    category.addEventListener('change', updateFields);
    const yearSelect = document.getElementById('ad-year');
    if (yearSelect && yearSelect.options.length === 1) {
        for (let year = new Date().getFullYear(); year >= 1990; year--) {
            yearSelect.add(new Option(String(year), String(year)));
        }
    }

    updateFields();
    return updateFields;

}

function showTradeUpNotification(message, type = 'success') {
    let container = document.getElementById('tradeup-notifications');

    if (!container) {
        container = document.createElement('div');
        container.id = 'tradeup-notifications';
        container.style.cssText = `
            position:fixed;top:25px;right:25px;z-index:999999;
            display:flex;flex-direction:column;gap:12px;
            width:min(380px,calc(100vw - 40px));direction:rtl;
        `;
        document.body.appendChild(container);
    }

    const settings = {
        success: { icon: '✓', title: 'הפעולה הצליחה', color: '#a78bfa' },
        error: { icon: '✕', title: 'משהו השתבש', color: '#fb7185' },
        info: { icon: 'ℹ', title: 'לתשומת לבך', color: '#60a5fa' }
    };

    const style = settings[type] || settings.info;
    const notification = document.createElement('div');

    notification.style.cssText = `
        display:flex;align-items:center;gap:14px;padding:18px;
        background:linear-gradient(135deg,#211936,#12101d);
        border:1px solid rgba(167,139,250,.35);
        border-right:4px solid ${style.color};
        border-radius:16px;color:white;
        box-shadow:0 12px 35px rgba(0,0,0,.4);
        opacity:0;transform:translateX(25px);
        transition:all .35s ease;
    `;

    const icon = document.createElement('div');
    icon.textContent = style.icon;
    icon.style.cssText = `
        width:42px;height:42px;flex-shrink:0;
        display:flex;align-items:center;justify-content:center;
        border-radius:12px;background:${style.color}22;
        color:${style.color};font-size:23px;font-weight:bold;
    `;

    const content = document.createElement('div');
    const title = document.createElement('div');
    title.textContent = style.title;
    title.style.cssText = 'font-size:15px;font-weight:bold;margin-bottom:5px;';

    const text = document.createElement('div');
    text.textContent = message;
    text.style.cssText = 'font-size:13px;color:#c4bdd5;line-height:1.5;';

    content.append(title, text);
    notification.append(icon, content);
    container.appendChild(notification);

    requestAnimationFrame(() => {
        notification.style.opacity = '1';
        notification.style.transform = 'translateX(0)';
    });

    setTimeout(() => {
        notification.style.opacity = '0';
        notification.style.transform = 'translateX(25px)';
        setTimeout(() => notification.remove(), 350);
    }, 3500);
}

function showTradeUpConfirm(message) {
    return new Promise(resolve => {
        let overlay = document.getElementById('tradeup-confirm-overlay');

        if (!overlay) {
            overlay = document.createElement('div');
            overlay.id = 'tradeup-confirm-overlay';
            overlay.style.cssText = `
                position:fixed;inset:0;z-index:1000000;
                display:flex;align-items:center;justify-content:center;
                padding:20px;background:rgba(15,23,42,.72);
                direction:rtl;
            `;

            const box = document.createElement('div');
            box.style.cssText = `
                width:min(420px,100%);padding:24px;border-radius:16px;
                background:white;color:#172033;box-shadow:0 20px 50px rgba(0,0,0,.35);
                text-align:center;
            `;

            const text = document.createElement('p');
            text.id = 'tradeup-confirm-message';
            text.style.cssText = 'margin:0 0 20px;font-size:16px;line-height:1.6;';

            const actions = document.createElement('div');
            actions.style.cssText = 'display:flex;gap:10px;justify-content:center;';

            const cancel = document.createElement('button');
            cancel.type = 'button';
            cancel.textContent = 'ביטול';
            cancel.style.cssText = 'border:1px solid #cbd5e1;border-radius:9px;padding:10px 18px;background:white;color:#334155;font-weight:bold;cursor:pointer;';

            const approve = document.createElement('button');
            approve.type = 'button';
            approve.textContent = 'אישור';
            approve.style.cssText = 'border:0;border-radius:9px;padding:10px 18px;background:#2563eb;color:white;font-weight:bold;cursor:pointer;';

            cancel.addEventListener('click', () => {
                overlay.remove();
                resolve(false);
            });

            approve.addEventListener('click', () => {
                overlay.remove();
                resolve(true);
            });

            overlay.addEventListener('click', event => {
                if (event.target === overlay) {
                    overlay.remove();
                    resolve(false);
                }
            });

            actions.append(cancel, approve);
            box.append(text, actions);
            overlay.appendChild(box);
            document.body.appendChild(overlay);
        }

        document.getElementById('tradeup-confirm-message').textContent = message;
    });
}

/* ==========================================
   מודעות דוגמה
========================================== */

const defaultAds = [
    { id: 1, title: "אופנוע ספורט שנת 2023", price: "42,000 ₪", category: "motorcycles", image: "images/mt07.jpg", desc: "אופנוע ספורט במצב טוב, קילומטראז' נמוך ומטופל.", userId: 101, isDemo: true },
    { id: 2, title: "אופנוע ספורט 2022", price: "34,500 ₪", category: "motorcycles", image: "images/ninja.jpg", desc: "אופנוע ספורט יד שנייה, ללא תאונות ומטופל בשירות קבוע.", userId: 106, isDemo: true },
    { id: 3, title: "אופנוע שטח-כביש שנת 2021", price: "39,000 ₪", category: "motorcycles", image: "images/honda.jpg", desc: "אופנוע שטח-כביש שמור, מתאים לנסיעה ביומיום ולטיולים.", userId: 107, isDemo: true },
    { id: 10, title: "רכב שטח וטרקטורון", price: "64,000 ₪", category: "atv", image: "images/atv.jpg", desc: "רכב שטח גדול, שמור ומוכן לשימוש.", userId: 101, isDemo: true },
    { id: 4, title: "קטנוע 125 סמ״ק שנת 2022", price: "18,500 ₪", category: "scooters", image: "images/xmax.jpg", desc: "קטנוע שמור מאוד, טיפול גדול נעשה לאחרונה.", userId: 101, isDemo: true },
    { id: 7, title: "רכב ספורט ידני 2012", price: "28,000 ₪", category: "cars", image: "images/cars.jpg", desc: "רכב ספורט, מנוע 1.4 טורבו, שמור ומטופל בזמן.", userId: 103, isDemo: true },
    { id: 8, title: "רכב 2023", price: "165,000 ₪", category: "cars", image: "images/hyundai.jpg", desc: "רכב במצב מצוין, יד ראשונה.", userId: 110, isDemo: true },
    { id: 12, title: "דירת 4 חדרים למכירה בכרמי גת", price: "1,850,000 ₪", category: "realestate-sell", image: "images/realestate.jpg", desc: "קומה גבוהה, נוף פתוח ומרפסת שמש.", userId: 102, isDemo: true },
    { id: 14, title: "דירת שותפים להשכרה בבית שמש", price: "3,200 ₪", category: "realestate-rent", image: "images/apartment.jpg", desc: "משופצת, ממוזגת וקרובה לתחבורה ציבורית.", userId: 104, isDemo: true },
    { id: 16, title: "קונסולת משחקים", price: "2,400 ₪", category: "electronics", image: "images/ps5.jpg", desc: "מגיע עם שני שלטים ובקופסה המקורית.", userId: 101, isDemo: true },
    { id: 17, title: "טלפון חכם 256GB", price: "4,200 ₪", category: "electronics", image: "images/iphone.jpg", desc: "טלפון חכם במצב טוב.", userId: 115, isDemo: true },
    { id: 18, title: "ספה פינתית ענקית לסלון", price: "1,200 ₪", category: "furniture", image: "images/furniture.jpg", desc: "צבע אפור כהה, בד רחיץ ונוחה מאוד.", userId: 116, isDemo: true },
    { id: 20, title: "כלב גזעי עם תעודות", price: "3,900 ₪", category: "pets", image: "images/husky.jpg", desc: "כלב טוב ומתחבר עם כולם.", userId: 118, isDemo: true },
    { id: 21, title: "דרושים שליחים עם קטנוע / רכב", price: "12,000 ₪", category: "jobs", image: "images/jobs.jpg", desc: "עבודה באזור קריית גת והסביבה.", userId: 119, isDemo: true }
];

/* ==========================================
   טעינה ושמירה מקומית
========================================== */

function loadAds() {
    try {
        const saved = localStorage.getItem(STORAGE_KEY);

        if (saved === null) {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(defaultAds));
            return [...defaultAds];
        }

        const parsed = JSON.parse(saved);
        if (!Array.isArray(parsed)) return [...defaultAds];

        const demoDefaultsById = new Map(
            defaultAds.map(ad => [String(ad.id), ad])
        );

        const migrated = parsed.map(ad => {
            if (!ad.isDemo) return ad;

            const replacement = demoDefaultsById.get(String(ad.id));
            return replacement ? { ...replacement, ...ad, ...replacement } : ad;
        });

        localStorage.setItem(STORAGE_KEY, JSON.stringify(migrated));
        return migrated;

    } catch (error) {
        console.error('TradeUp storage error:', error);
        return [...defaultAds];
    }
}

adsData = loadAds();

function saveAds() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(adsData));
    } catch (error) {
        showTradeUpNotification('לא ניתן לשמור את המודעה באחסון המקומי.', 'error');
        console.error(error);
    }
}

/* ==========================================
   כלי עזר
========================================== */

function cleanNumber(value) {
    return String(value ?? '').replace(/[^\d]/g, '');
}

function getWhatsAppNumber(phone) {
    let number = cleanNumber(phone);
    if (number.startsWith('0')) number = '972' + number.slice(1);
    return number;
}

function formatNumber(value) {
    const number = cleanNumber(value);
    return number ? Number(number).toLocaleString('en-US') : '';
}

function formatPrice(value) {
    const number = typeof value === 'number'
        ? value.toLocaleString('en-US')
        : formatNumber(value);
    return number ? `${number} ₪` : 'לא צוין מחיר';
}

function safeText(value) {
    return String(value ?? '');
}

function normalizeImagePath(value) {
    const path = safeText(value).trim();
    if (!path) return 'images/default.jpg';
    return path;
}

function getAdImages(ad) {
    const images = Array.isArray(ad.images) ? ad.images : [];
    const allImages = [ad.image, ...images]
        .filter(Boolean)
        .map(normalizeImagePath);
    const uniqueImages = [...new Set(allImages)];
    return uniqueImages.length ? uniqueImages : ['images/default.jpg'];
}

function getValue(id) {
    return document.getElementById(id)?.value?.trim() || '';
}

function getOptionalNumber(id) {
    const value = getValue(id);
    return value === '' ? null : Number(cleanNumber(value));
}

/* ==========================================
   כרטיס מודעה
========================================== */

function createAdCard(ad, showDeleteBtn = false) {
    const card = document.createElement('div');

    card.className = ad.isPremium
        ? 'ad-card premium-ad-card'
        : 'ad-card';

    const imageFit = ad.category === 'jobs' ? 'contain' : 'cover';

    const demoTag = ad.isDemo
        ? '<span class="demo-label">מודעת דמה</span>'
        : '';

    const premiumTag = ad.isPremium
        ? '<span class="premium-label">👑 פרימיום</span>'
        : '';

    const editButton = showDeleteBtn
        ? '<button class="edit-ad-btn" aria-label="עריכת מודעה">✏️</button>'
        : '';

    const deleteButton = showDeleteBtn
        ? '<button class="delete-ad-btn" aria-label="מחיקת מודעה">✕</button>'
        : '';

    card.innerHTML = `
        <div class="ad-card-image">
            ${demoTag}
            ${premiumTag}
            ${deleteButton}
            ${editButton}
            <img
                alt=""
                style="object-fit:${imageFit}"
            >
            <button class="ad-gallery-arrow ad-gallery-previous" type="button"
                aria-label="תמונה קודמת" hidden>❮</button>
            <button class="ad-gallery-arrow ad-gallery-next" type="button"
                aria-label="תמונה הבאה" hidden>❯</button>
            <span class="ad-gallery-counter" aria-live="polite" hidden></span>
        </div>
        <div class="ad-card-content">
            <div class="ad-category"></div>
            <h3></h3>
            <div class="ad-model"></div>
            <p></p>
            <div class="ad-location"></div>
            <div class="ad-price"></div>
        </div>
    `;

    const image = card.querySelector('.ad-card-image img');
    image.alt = safeText(ad.title);
    const images = getAdImages(ad);
    let currentImageIndex = 0;
    const previousImageButton = card.querySelector('.ad-gallery-previous');
    const nextImageButton = card.querySelector('.ad-gallery-next');
    const imageCounter = card.querySelector('.ad-gallery-counter');

    function showCardImage(index) {
        currentImageIndex = (index + images.length) % images.length;
        image.src = images[currentImageIndex];
        if (imageCounter) {
            imageCounter.textContent = `${currentImageIndex + 1} / ${images.length}`;
        }
    }

    if (images.length > 1) {
        previousImageButton.hidden = false;
        nextImageButton.hidden = false;
        imageCounter.hidden = false;
        previousImageButton.addEventListener('click', event => {
            event.stopPropagation();
            showCardImage(currentImageIndex - 1);
        });
        nextImageButton.addEventListener('click', event => {
            event.stopPropagation();
            showCardImage(currentImageIndex + 1);
        });
        const imageArea = card.querySelector('.ad-card-image');
        let touchStartX = null;
        imageArea.addEventListener('touchstart', event => {
            touchStartX = event.changedTouches[0].clientX;
        }, { passive: true });
        imageArea.addEventListener('touchend', event => {
            if (touchStartX === null) return;
            const distance = event.changedTouches[0].clientX - touchStartX;
            touchStartX = null;
            if (Math.abs(distance) < 40) return;
            showCardImage(currentImageIndex + (distance > 0 ? -1 : 1));
        }, { passive: true });
    }

    showCardImage(0);
    image.onerror = () => {
        image.onerror = null;
        image.src = 'images/default.jpg';
    };

    card.querySelector('h3').textContent = safeText(ad.title);
    card.querySelector('.ad-category').textContent = getCategoryLabel(ad.category);
    card.querySelector('.ad-card-content p').textContent = safeText(ad.desc);
    card.querySelector('.ad-price').textContent = formatAdPrice(ad);

    const modelElement = card.querySelector('.ad-model');

    if (ad.model) {
        modelElement.textContent = `דגם: ${safeText(ad.model)}`;
    } else {
        modelElement.style.display = 'none';
    }

    const locationElement = card.querySelector('.ad-location');

    if (ad.city) {
        locationElement.textContent = `📍 ${safeText(ad.city)}`;
    } else {
        locationElement.style.display = 'none';
    }

    const editBtn = card.querySelector('.edit-ad-btn');

    if (editBtn) {
        editBtn.addEventListener('click', event => {
            event.stopPropagation();
            window.location.href =
                `edit-ad.html?id=${encodeURIComponent(ad.id)}`;
        });
    }

    const deleteBtn = card.querySelector('.delete-ad-btn');

    if (deleteBtn) {
        deleteBtn.addEventListener('click', async event => {
            event.stopPropagation();

            const user = firebase.auth().currentUser;

            if (!user || user.uid !== ad.userId) {
                showTradeUpNotification('אין לך הרשאה למחוק מודעה זו', 'error');
                return;
            }

            const confirmed = await showTradeUpConfirm('אתה בטוח שברצונך למחוק את המודעה?');
            if (!confirmed) return;

            try {
                await db.collection('ads').doc(String(ad.id)).delete();

                card.remove();

                adsData = adsData.filter(item => String(item.id) !== String(ad.id));

                showTradeUpNotification('המודעה נמחקה בהצלחה!', 'success');

            } catch (error) {
                console.error('Delete ad error:', error);
                alert(error.code + ' - ' + error.message);
                showTradeUpNotification('לא הצלחנו למחוק את המודעה', 'error');
            }
        });
    }

    card.addEventListener('click', event => {
        if (event.target.closest('button')) return;

        window.location.href =
            `product.html?id=${encodeURIComponent(ad.id)}`;
    });

    return card;
}

function displayHomeAds(ads) {
    const container = document.getElementById('ads-container');
    if (!container) return;

    container.innerHTML = '';

    if (!ads.length) {
        container.innerHTML =
            '<p class="loading-text">לא נמצאו מודעות מתאימות</p>';
        return;
    }

    ads.slice(0, visibleAdsCount)
        .forEach(ad => container.appendChild(createAdCard(ad)));
}

function updateLoadMoreButton() {
    const button = document.getElementById('load-more-ads');
    if (!button) return;

    button.hidden = filteredAdsCount <= visibleAdsCount;
    button.disabled = false;
    button.textContent = 'טען מודעות נוספות';
}

function loadMoreAds() {
    visibleAdsCount += ADS_PAGE_SIZE;
    applyHomeFilters();
}

async function initFavoritesPage() {
    const container = document.getElementById('favorites-container');
    if (!container) return;

    let favoriteIds = [];
    try {
        const saved = JSON.parse(localStorage.getItem('tradeup_favorites') || '[]');
        favoriteIds = Array.isArray(saved) ? saved.map(String) : [];
    } catch (error) {
        favoriteIds = [];
    }

    if (!favoriteIds.length) {
        container.innerHTML =
            '<p class="loading-text">עדיין לא שמרת מודעות במועדפים.</p>';
        return;
    }

    container.innerHTML =
        '<p class="loading-text">טוען את המודעות השמורות...</p>';

    const favoriteAds = [];
    for (const id of favoriteIds) {
        try {
            const doc = await db.collection('ads').doc(id).get();
            if (doc.exists) {
                favoriteAds.push({ ...doc.data(), id: doc.id });
                continue;
            }
        } catch (error) {
            console.error('Favorite ad loading error:', error);
        }

        if (isLocalDevelopment()) {
            const localAd = adsData.find(ad => String(ad.id) === id);
            if (localAd) favoriteAds.push(localAd);
        }
    }

    container.innerHTML = '';
    if (!favoriteAds.length) {
        container.innerHTML =
            '<p class="loading-text">לא נמצאו מודעות שמורות זמינות.</p>';
        return;
    }

    favoriteAds.forEach(ad => container.appendChild(createAdCard(ad)));
}


function initUnreadMessagesBadge() {
    const badge = document.getElementById('unread-messages-badge');

    if (!badge) return;

    let unsubscribeConversations = null;
    let messageListeners = new Map();
    let unreadCounts = new Map();

    function updateBadge() {
        const total = Array.from(unreadCounts.values())
            .reduce((sum, count) => sum + count, 0);

        badge.textContent = total > 99 ? '99+' : String(total);
        badge.hidden = total === 0;
    }

    firebase.auth().onAuthStateChanged(user => {
        if (unsubscribeConversations) {
            unsubscribeConversations();
            unsubscribeConversations = null;
        }

        messageListeners.forEach(listener => listener.unsubscribe());
        messageListeners.clear();
        unreadCounts.clear();
        updateBadge();

        if (!user) return;

        unsubscribeConversations = db.collection('conversations')
            .where('participants', 'array-contains', user.uid)
            .onSnapshot(snapshot => {
                const activeIds = new Set();

                snapshot.forEach(doc => {
                    const conversation = doc.data();
                    const isBuyer = conversation.buyerId === user.uid;

                    const readAt = isBuyer
                        ? conversation.lastReadAtBuyer
                        : conversation.lastReadAtSeller;

                    const readAtMillis = readAt && readAt.toMillis
                        ? readAt.toMillis()
                        : 0;

                    activeIds.add(doc.id);

                    const existing = messageListeners.get(doc.id);

                    if (existing && existing.readAtMillis === readAtMillis) {
                        return;
                    }

                    if (existing) {
                        existing.unsubscribe();
                        messageListeners.delete(doc.id);
                    }

                    unreadCounts.delete(doc.id);

                    const readTimestamp = firebase.firestore.Timestamp
                        .fromMillis(readAtMillis);

                    const unsubscribe = db.collection('conversations')
                        .doc(doc.id)
                        .collection('messages')
                        .where('createdAt', '>', readTimestamp)
                        .onSnapshot(messagesSnapshot => {
                            let unread = 0;

                            messagesSnapshot.forEach(messageDoc => {
                                if (messageDoc.data().senderId !== user.uid) {
                                    unread++;
                                }
                            });

                            unreadCounts.set(doc.id, unread);
                            updateBadge();
                        }, error => {
                            console.error('Unread messages error:', error);
                        });

                    messageListeners.set(doc.id, {
                        unsubscribe,
                        readAtMillis
                    });
                });

                messageListeners.forEach((listener, id) => {
                    if (!activeIds.has(id)) {
                        listener.unsubscribe();
                        messageListeners.delete(id);
                        unreadCounts.delete(id);
                    }
                });

                updateBadge();

            }, error => {
                console.error('Conversation badge error:', error);
            });
    });
}

function initMessagesPage() {
    const list = document.getElementById('conversation-list');
    const threadTitle = document.getElementById('conversation-thread-title');
    const threadMessages = document.getElementById('conversation-thread-messages');
    const form = document.getElementById('conversation-send-form');
    const input = document.getElementById('conversation-send-input');
    const sendButton = form ? form.querySelector('button') : null;
    if (!list || !threadTitle || !threadMessages || !form || !input) return;

    let activeConversationId = null;
    let unsubscribeMessages = null;

    firebase.auth().onAuthStateChanged(async user => {
        if (!user) {
            list.innerHTML =
                '<p class="loading-text">יש להתחבר כדי לצפות בשיחות.</p>';
            return;
        }

        try {
            const snapshot = await db.collection('conversations')
                .where('participants', 'array-contains', user.uid)
                .get();

            list.innerHTML = '';
            if (!snapshot.docs.length) {
                list.innerHTML =
                    '<p class="loading-text">אין שיחות פעילות כרגע.</p>';
                return;
            }

            snapshot.docs.forEach(doc => {
                const conversation = doc.data();
                const button = document.createElement('button');
                button.type = 'button';
                button.className = 'conversation-item';
                button.innerHTML =
                    '<strong></strong><span></span>';
                button.querySelector('strong').textContent =
                    conversation.title || 'שיחה על מודעה';
                button.querySelector('span').textContent =
                    conversation.updatedAt && conversation.updatedAt.toDate
                        ? conversation.updatedAt.toDate().toLocaleString('he-IL')
                        : 'שיחה פעילה';

                button.addEventListener('click', () => {
                    activeConversationId = doc.id;
                    const readField = conversation.buyerId === user.uid
    ? 'lastReadAtBuyer'
    : 'lastReadAtSeller';

db.collection('conversations')
    .doc(doc.id)
    .update({
        [readField]: firebase.firestore.FieldValue.serverTimestamp()
    })
    .catch(error => {
        console.error('Mark messages as read error:', error);
    });
                    threadTitle.textContent =
                        conversation.title || 'שיחה על מודעה';
                    threadMessages.innerHTML =
                        '<p class="loading-text">טוען הודעות...</p>';
                    input.disabled = false;
                    if (sendButton) sendButton.disabled = false;

                    if (unsubscribeMessages) unsubscribeMessages();
                    unsubscribeMessages = db.collection('conversations')
                        .doc(doc.id)
                        .collection('messages')
                        .orderBy('createdAt', 'asc')
                        .onSnapshot(messagesSnapshot => {
                            threadMessages.innerHTML = '';
                            messagesSnapshot.docs.forEach(messageDoc => {
                                const message = messageDoc.data();
                                const bubble = document.createElement('div');
                                bubble.className =
                                    message.senderId === user.uid
                                        ? 'conversation-bubble outgoing'
                                        : 'conversation-bubble incoming';
                                bubble.textContent = message.text || '';
                                threadMessages.appendChild(bubble);
                            });
                        }, () => {
                            threadMessages.innerHTML =
                                '<p class="loading-text">לא הצלחנו לטעון הודעות.</p>';
                        });
                });

                list.appendChild(button);
            });
        } catch (error) {
            list.innerHTML =
                '<p class="loading-text">לא הצלחנו לטעון את השיחות.</p>';
            console.error('Conversation loading error:', error);
        }
    });

    form.addEventListener('submit', async event => {
        event.preventDefault();
        if (!activeConversationId) return;

        const text = input.value.trim();
        if (!text) return;

        const user = firebase.auth().currentUser;
        if (!user) return;

        try {
            const conversationRef = db.collection('conversations').doc(activeConversationId);
            const batch = db.batch();
            batch.set(conversationRef.collection('messages').doc(), {
                text,
                senderId: user.uid,
                createdAt: firebase.firestore.FieldValue.serverTimestamp()
            });
            batch.update(conversationRef, {
                    updatedAt: firebase.firestore.FieldValue.serverTimestamp()
                });
            await batch.commit();

            input.value = '';
        } catch (error) {
            showTradeUpNotification('לא הצלחנו לשלוח את ההודעה.', 'error');
            console.error('Conversation send error:', error);
        }
    });
}

function displayMyAds() {
    const welcome = document.getElementById('welcome-title');
    const container = document.getElementById('my-ads-container');

    if (!container) return;

    firebase.auth().onAuthStateChanged(async user => {
        if (!user) {
            if (welcome) welcome.textContent = 'שלום, אורח';

            container.innerHTML =
                '<p class="loading-text">יש להתחבר כדי לצפות במודעות שלך.</p>';
            return;
        }

        currentUserId = user.uid;

        if (welcome) welcome.textContent = `שלום, ${user.email}`;

        container.innerHTML =
            '<p class="loading-text">טוען את המודעות שלך...</p>';

        try {
            const snapshot = await db.collection('ads')
                .where('userId', '==', user.uid)
                .get();

            const myAds = sortAdsByDate(snapshot.docs.map(doc => ({
                ...doc.data(),
                id: doc.id
            })));

            container.innerHTML = '';

            if (!myAds.length) {
                container.innerHTML =
                    '<p class="loading-text">עדיין לא פרסמת מודעות</p>';
                return;
            }

            myAds.forEach(ad => {
                container.appendChild(createAdCard(ad, true));
            });

        } catch (error) {
            console.error('My ads loading error:', error);
            container.innerHTML =
                '<p class="loading-text">לא הצלחנו לטעון את המודעות. נסה שוב.</p>';
        }
    });
}

function filterCategory(categoryName) {
    activeCategoryFilter = categoryName === 'realestate-commercial'
        ? 'commercial'
        : categoryName;
    const select = document.getElementById('filter-category');
    if (select) select.value = activeCategoryFilter;
    applyHomeFilters();
}

/* ==========================================
   חיפוש
========================================== */

function initSearch() {
    const input = document.getElementById('main-search')
        || document.querySelector('.search-container input');

    const button = document.getElementById('search-button')
        || document.querySelector('.search-container button');

    if (!input || !button) return;

    function runSearch() {
        activeSearchQuery = input.value.trim().toLowerCase();
        applyHomeFilters();
    }

    button.addEventListener('click', runSearch);

    input.addEventListener('keydown', event => {
        if (event.key === 'Enter') runSearch();
    });

    const category = document.getElementById('filter-category');
    const city = document.getElementById('filter-city');
    const minimum = document.getElementById('filter-min-price');
    const maximum = document.getElementById('filter-max-price');

    if (category) {
        category.addEventListener('change', () => {
            activeCategoryFilter = category.value;
            applyHomeFilters();
        });
    }

    if (city) {
        city.addEventListener('input', () => {
            activeCityFilter = city.value.trim().toLowerCase();
            applyHomeFilters();
        });
    }

    const updatePriceFilters = () => {
        minimumPriceFilter = minimum && minimum.value !== ''
            ? Number(cleanNumber(minimum.value))
            : null;
        maximumPriceFilter = maximum && maximum.value !== ''
            ? Number(cleanNumber(maximum.value))
            : null;
        applyHomeFilters();
    };

    if (minimum) minimum.addEventListener('input', updatePriceFilters);
    if (maximum) maximum.addEventListener('input', updatePriceFilters);

    const clearButton = document.getElementById('clear-ad-filters');
    if (clearButton) {
        clearButton.addEventListener('click', () => {
            activeCategoryFilter = 'all';
            activeSearchQuery = '';
            activeCityFilter = '';
            minimumPriceFilter = null;
            maximumPriceFilter = null;
            visibleAdsCount = ADS_PAGE_SIZE;

            if (input) input.value = '';
            if (category) category.value = 'all';
            if (city) city.value = '';
            if (minimum) minimum.value = '';
            if (maximum) maximum.value = '';

            applyHomeFilters();
        });
    }
}

function applyHomeFilters() {
    const search = activeSearchQuery;
    const filtered = sortAdsByDate(adsData).filter(ad => {
        if (activeCategoryFilter !== 'all') {
            const categoryMatches = activeCategoryFilter === 'commercial'
                ? ['commercial', 'realestate-commercial'].includes(ad.category)
                : ad.category === activeCategoryFilter;
            if (!categoryMatches) return false;
        }

        if (activeCityFilter
            && !String(ad.city || '').toLowerCase().includes(activeCityFilter)) {
            return false;
        }

        const price = getAdPriceValue(ad);
        if (minimumPriceFilter !== null
            && (price === null || price < minimumPriceFilter)) return false;
        if (maximumPriceFilter !== null
            && (price === null || price > maximumPriceFilter)) return false;

        if (!search) return true;
        const searchable = [
            ad.title, ad.desc, ad.city, ad.subcategory,
            getCategoryLabel(ad.category)
        ].join(' ').toLowerCase();
        return searchable.includes(search);
    });

    filteredAdsCount = filtered.length;
    displayHomeAds(filtered);
    updateLoadMoreButton();
}

/* ==========================================
   עיצוב מספרים
========================================== */

function initNumberFormatting() {
    ['ad-price', 'edit-price', 'filter-min-price', 'filter-max-price', 'ad-km', 'ad-engine', 'ad-hours', 'ad-area']
        .forEach(id => {
            const input = document.getElementById(id);
            if (!input) return;

            input.addEventListener('input', () => {
                const digits = cleanNumber(input.value);
                input.value = digits
                    ? Number(digits).toLocaleString('en-US')
                    : '';
            });
        });
}


let selectedAdFiles = [];

function initAdImageUpload() {
    const input = document.getElementById('ad-upload');
    const preview = document.getElementById('ad-image-preview');
    const clearButton = document.getElementById('clear-ad-upload');

    if (!input || !preview) return;

    preview.style.cssText =
        'display:grid;grid-template-columns:repeat(auto-fit,minmax(100px,1fr));gap:10px;margin-top:10px;';

    function renderPreview() {
        preview.replaceChildren();

        selectedAdFiles.forEach((file, index) => {
            const card = document.createElement('div');

            card.style.cssText =
                'position:relative;aspect-ratio:4/3;border-radius:10px;overflow:hidden;border:1px solid #dbe4f0;background:#eef3f8;';

            const img = document.createElement('img');

            img.src = URL.createObjectURL(file);
            img.alt = file.name;
            img.style.cssText =
                'width:100%;height:100%;object-fit:cover;';

            img.onload = () => URL.revokeObjectURL(img.src);

            const removeButton = document.createElement('button');

            removeButton.type = 'button';
            removeButton.textContent = '×';
            removeButton.style.cssText =
                'position:absolute;top:5px;right:5px;background:#dc2626;color:white;border:0;border-radius:50%;width:26px;height:26px;cursor:pointer;';

            removeButton.addEventListener('click', () => {
                selectedAdFiles.splice(index, 1);
                renderPreview();
            });

            card.append(img, removeButton);
            preview.appendChild(card);
        });
    }

    input.addEventListener('change', () => {
        const newFiles = Array.from(input.files || []);

        if (selectedAdFiles.length + newFiles.length > 5) {
            showTradeUpNotification(
                'ניתן להעלות עד 5 תמונות בלבד.',
                'error'
            );
            input.value = '';
            return;
        }

        for (const file of newFiles) {
            if (
                !['image/jpeg', 'image/png', 'image/webp'].includes(file.type)
                || file.size > 5 * 1024 * 1024
            ) {
                showTradeUpNotification(
                    'יש לבחור JPG, PNG או WebP עד 5MB.',
                    'error'
                );
                input.value = '';
                return;
            }
        }

        selectedAdFiles.push(...newFiles);

        input.value = '';
        renderPreview();
    });

    if (clearButton) {
        clearButton.addEventListener('click', () => {
            selectedAdFiles = [];
            input.value = '';
            renderPreview();

            showTradeUpNotification(
                'כל התמונות הוסרו.',
                'info'
            );
        });
    }
}



async function uploadSelectedAdImages(files, userId, adId) {
    if (!files || !files.length) return [];

    if (files.length > 5) {
        throw new Error('ניתן להעלות עד 5 תמונות בלבד.');
    }

    if (files.some(file =>
        !['image/jpeg', 'image/png', 'image/webp'].includes(file.type)
        || file.size > 5 * 1024 * 1024
    )) {
        throw new Error(
            'יש לבחור עד 5 תמונות נתמכות, בגודל של עד 5MB לתמונה.'
        );
    }

    const urls = [];

    for (const file of files) {
        const formData = new FormData();

        formData.append('file', file);
        formData.append('upload_preset', 'tradeup_upload');

        const response = await fetch(
            'https://api.cloudinary.com/v1_1/s4pgfskh/image/upload',
            {
                method: 'POST',
                body: formData
            }
        );

        const result = await response.json();

        if (!response.ok || !result.secure_url) {
            console.error('Cloudinary upload error:', result);

            throw new Error(
                result.error?.message || 'העלאת התמונה נכשלה.'
            );
        }

        urls.push(result.secure_url);
    }

    return urls;
}

/* ==========================================
   פרסום מודעה חדשה
========================================== */

function initCreateAdForm() {
    const form = document.getElementById('new-ad-form');
    if (!form) return;

    const publishStatus = document.getElementById('ad-publish-status');
    const setPublishStatus = (message, isError = true) => {
        if (!publishStatus) return;
        publishStatus.textContent = message;
        publishStatus.style.color = isError ? '#b91c1c' : '#166534';
    };

    form.addEventListener('invalid', () => {
        setPublishStatus('יש להשלים את כל שדות החובה ולבדוק שהערכים תקינים.');
    }, true);
    form.addEventListener('input', () => setPublishStatus(''));

    form.addEventListener('submit', async event => {
        event.preventDefault();
        setPublishStatus('');

        const submitButton = form.querySelector('button[type="submit"]');
        if (submitButton && submitButton.disabled) return;
        if (submitButton) submitButton.disabled = true;

        const auth = firebase.auth();
        let user = auth.currentUser;
        if (!user) {
            try {
                user = await new Promise((resolve, reject) => {
                    let unsubscribe = () => {};
                    unsubscribe = auth.onAuthStateChanged(
                        authenticatedUser => {
                            unsubscribe();
                            resolve(authenticatedUser);
                        },
                        error => {
                            unsubscribe();
                            reject(error);
                        }
                    );
                });
            } catch (error) {
                console.error('Authentication state error:', error);
                setPublishStatus('לא הצלחנו לבדוק את מצב ההתחברות. בדוק את החיבור ונסה שוב.');
                showTradeUpNotification('לא הצלחנו לבדוק את מצב ההתחברות.', 'error');
                if (submitButton) submitButton.disabled = false;
                return;
            }
        }

        if (!user) {
            setPublishStatus('צריך להתחבר לחשבון לפני פרסום מודעה.');
            showTradeUpNotification('יש להתחבר לפני פרסום מודעה.', 'error');
            window.location.href = 'login.html';
            if (submitButton) submitButton.disabled = false;
            return;
        }

        currentUserId = user.uid;

        const title = getValue('ad-title');
        const city = getValue('ad-city');
        const model = getValue('ad-model');
        const price = cleanNumber(getValue('ad-price'));
        const category = getValue('ad-category');
        const description = getValue('ad-desc');
        const phone = cleanNumber(getValue('ad-phone'));

        if (!title || price === '' || !category || !city || !description || !phone) {
            setPublishStatus('יש למלא כותרת, מחיר, קטגוריה, עיר, תיאור וטלפון.');
            showTradeUpNotification('יש למלא את כל שדות החובה.', 'error');
            if (submitButton) submitButton.disabled = false;
            return;
        }

        if (!/^0\d{8,9}$/.test(phone)) {
            setPublishStatus('מספר הטלפון לא תקין. יש להזין מספר ישראלי שמתחיל ב־0.');
            showTradeUpNotification('יש להזין מספר טלפון ישראלי תקין.', 'error');
            if (submitButton) submitButton.disabled = false;
            return;
        }

        const vehicleCategories = [
            'cars', 'motorcycles', 'scooters', 'atv'
        ];

        const licenseNumber = getValue('ad-license');

        if (vehicleCategories.includes(category) && !licenseNumber) {
            setPublishStatus('במודעת רכב, אופנוע או טרקטורון חובה למלא מספר רישוי.');
            showTradeUpNotification('יש להזין מספר רישוי לצורך אימות המודעה.', 'error');
            if (submitButton) submitButton.disabled = false;
            return;
        }

        const newAd = {
            title,
            city,
            model,
            price: formatNumber(price) + ' ₪',
            priceNumber: Number(price),
            category,
            subcategory: getValue('ad-subcategory'),
            image: getValue('ad-image'),
            images: getValue('ad-image') ? [getValue('ad-image')] : [],
            desc: description,
            userId: user.uid,
            isDemo: false,
            isPremium: false,
            phone,
            year: getValue('ad-year'),
            hand: getValue('ad-hand'),
            manufacturer: getValue('ad-manufacturer'),
            km: cleanNumber(getValue('ad-km')),
            engine: cleanNumber(getValue('ad-engine')),
            hours: cleanNumber(getValue('ad-hours')),
            drive: getValue('ad-drive'),
            rooms: getValue('ad-rooms'),
            area: cleanNumber(getValue('ad-area')),
            floor: getValue('ad-floor'),
            propertyType: getValue('ad-property-type'),
            neighborhood: getValue('ad-neighborhood'),
            condition: getValue('ad-condition'),
            productType: getValue('ad-product-type'),
            brand: getValue('ad-brand'),
            warranty: getValue('ad-warranty'),
            furnitureType: getValue('ad-furniture-type'),
            dimensions: getValue('ad-dimensions'),
            breed: getValue('ad-breed'),
            petSpecies: getValue('ad-pet-species'),
            petAge: getValue('ad-pet-age'),
            petGender: getValue('ad-pet-gender'),
            petVaccinated: getValue('ad-pet-vaccinated'),
            petCage: getValue('ad-pet-cage'),
            petDetails: getValue('ad-pet-details'),
            jobType: getValue('ad-job-type'),
            createdAt: firebase.firestore.FieldValue.serverTimestamp()
        };
        const selectedImage = newAd.image;
        const uploadInput = document.getElementById('ad-upload');
       const uploadedFiles = [...selectedAdFiles];
        if (uploadedFiles.length + (selectedImage ? 1 : 0) > 5) {
            setPublishStatus('ניתן לשמור עד 5 תמונות למודעה.');
            showTradeUpNotification('ניתן לשמור עד 5 תמונות למודעה.', 'error');
            if (submitButton) submitButton.disabled = false;
            return;
        }

        // הסרת שדות ריקים כדי לשמור מסמך נקי
        Object.keys(newAd).forEach(key => {
            if (newAd[key] === '') delete newAd[key];
        });

        try {
            const adRef = db.collection('ads').doc();
            const batch = db.batch();

            const uploadedUrls = await uploadSelectedAdImages(
                uploadedFiles,
                user.uid,
                adRef.id
            );

            newAd.images = [...uploadedUrls, selectedImage]
                .filter(Boolean)
                .slice(0, 5);
            newAd.image = newAd.images[0] || '';

            batch.set(adRef, newAd);

            // מידע פרטי: מספר רישוי אינו נשמר במסמך המודעה הציבורי
            if (licenseNumber) {
                const privateRef = db.collection('privateAdData').doc(adRef.id);

                batch.set(privateRef, {
                    adId: adRef.id,
                    userId: user.uid,
                    licenseNumber: licenseNumber,
                    createdAt: firebase.firestore.FieldValue.serverTimestamp()
                });
            }

            await batch.commit();

            setPublishStatus(
                'המודעה פורסמה בהצלחה. מעביר אותך ללוח המודעות...',
                false
            );
            showTradeUpNotification('המודעה פורסמה בהצלחה!', 'success');

            setTimeout(() => {
                window.location.href = 'index.html';
            }, 1800);

        } catch (error) {
            console.error('Ad publishing error:', error);

            const errorCode = String(error.code || '');
            let errorMessage = 'לא הצלחנו לשמור את המודעה. נסה שוב.';
            if (errorCode.startsWith('storage/')) {
                errorMessage =
                    'העלאת תמונות מהמכשיר עדיין לא פעילה, ולכן המודעה לא פורסמה. אחסון תמונות צריך להיות מופעל באתר. בינתיים נקה את הקבצים ובחר תמונה מוכנה מהרשימה.';
            } else if (errorCode === 'permission-denied') {
                errorMessage =
                    'Firebase דחה את שמירת המודעה. התחבר מחדש ונסה שוב; אם זה נמשך, צריך לבדוק את הרשאות האתר.';
            } else if (errorCode === 'unauthenticated') {
                errorMessage = 'פג תוקף ההתחברות. התחבר מחדש ונסה לפרסם שוב.';
            } else if (errorCode === 'unavailable'
                || errorCode === 'auth/network-request-failed') {
                errorMessage = 'אין כרגע חיבור לשירות. בדוק את האינטרנט ונסה שוב.';
            } else if (errorCode) {
                errorMessage += ` קוד שגיאה: ${errorCode}.`;
            }

            setPublishStatus(errorMessage);
            showTradeUpNotification(
                errorMessage,
                'error'
            );
            if (submitButton) submitButton.disabled = false;
        }
    });
}

/* ==========================================
   בחירת שנתון ישנה - תמיכה בעמודים קודמים
========================================== */

function initYearSelect() {
    const select = document.getElementById('custom-year-select');
    const options = document.getElementById('custom-year-options');
    const hidden = document.getElementById('ad-year');
    const selected = document.getElementById('selected-year-text');

    if (!select || !options || !hidden || !selected) return;

    select.addEventListener('click', event => {
        event.stopPropagation();
        options.style.display =
            options.style.display === 'block' ? 'none' : 'block';
    });

    options.querySelectorAll('.year-opt').forEach(option => {
        option.addEventListener('click', event => {
            event.stopPropagation();

            const year = option.textContent.trim();

            hidden.value = year;
            selected.textContent = year;
            options.style.display = 'none';
        });
    });

    document.addEventListener('click', () => {
        options.style.display = 'none';
    });
}

/* ==========================================
   התנתקות
========================================== */

function initLogoutButton() {
    const logoutButton = document.getElementById('logout-btn');
    if (!logoutButton) return;

    logoutButton.addEventListener('click', async () => {
        try {
            await firebase.auth().signOut();
            showTradeUpNotification('התנתקת בהצלחה!', 'success');
            window.location.href = 'index.html';

        } catch (error) {
            console.error('Logout error:', error);
            showTradeUpNotification('לא הצלחנו להתנתק מהחשבון.', 'error');
        }
    });
}

/* ==========================================
   הצגת מפרט בעמוד המודעה
========================================== */

function renderProductSpecs(ad) {
    let container = document.getElementById('dynamic-product-specs');

    if (!container) {
        const productContainer =
            document.querySelector('.product-container');

        if (!productContainer) return;

        container = document.createElement('div');
        container.id = 'dynamic-product-specs';
        container.className = 'dynamic-product-specs';

        const description =
            document.getElementById('product-desc')
            || document.getElementById('product-description');

        if (description && description.parentElement) {
            description.parentElement.insertBefore(container, description);
        } else {
            productContainer.appendChild(container);
        }
    }

    container.innerHTML = '';

    const specs = [];

    const add = (label, value) => {
        if (value !== undefined && value !== null && String(value).trim() !== '') {
            specs.push([label, String(value)]);
        }
    };

    if (['cars', 'motorcycles', 'scooters', 'atv', 'boats'].includes(ad.category)) {
        add('יצרן', ad.manufacturer);
        add('דגם', ad.model);
        add('שנתון', ad.year);
        add('יד', ad.hand);
        add('נפח מנוע', ad.engine ? `${ad.engine} סמ״ק` : '');
    }

    if (ad.category === 'cars') {
        add('קילומטראז׳', ad.km ? `${formatNumber(ad.km)} ק״מ` : '');
    }

    if (ad.category === 'atv') {
        add('שעות מנוע', ad.hours);
        add('סוג הנעה', ad.drive);
    }

    if (['realestate-sell', 'realestate-rent', 'commercial'].includes(ad.category)) {
        add('שכונה', ad.neighborhood);
        add('מספר חדרים', ad.rooms);
        add('שטח', ad.area ? `${formatNumber(ad.area)} מ״ר` : '');
        add('קומה', ad.floor);
        add('סוג נכס', ad.propertyType);
    }

    if (['electronics', 'appliances', 'phones'].includes(ad.category)) {
        add('סוג מוצר', ad.productType);
        add('מותג', ad.brand);
        add('דגם', ad.model);
        add('אחריות', ad.warranty);
    }

    if (ad.category === 'furniture') {
        add('סוג רהיט', ad.furnitureType);
        add('מידות', ad.dimensions);
    }

    add('מצב המוצר', ad.condition);
    add('גזע / סוג', ad.breed);
    add('סוג בעל חיים', ad.petSpecies);
    add('גיל', ad.petAge);
    add('מין', ad.petGender);
    add('חיסונים', ad.petVaccinated);
    add('כלוב / ציוד', ad.petCage);
    add('פרטים נוספים', ad.petDetails);
    add('סוג משרה', ad.jobType);

    if (!specs.length) return;

    const heading = document.createElement('h3');
    heading.textContent = 'פרטי המוצר';
    heading.style.cssText = 'margin:20px 0 12px;color:inherit;';
    container.appendChild(heading);

    const grid = document.createElement('div');
    grid.style.cssText = `
        display:grid;
        grid-template-columns:repeat(auto-fit,minmax(150px,1fr));
        gap:10px;
    `;

    specs.forEach(([label, value]) => {
        const item = document.createElement('div');
        item.style.cssText = `
            padding:12px;
            border:1px solid rgba(128,128,128,.25);
            border-radius:10px;
        `;

        const name = document.createElement('strong');
        name.textContent = label;

        const content = document.createElement('div');
        content.textContent = value;
        content.style.marginTop = '5px';

        item.append(name, content);
        grid.appendChild(item);
    });

    container.appendChild(grid);
}

function appendTradeUpChatMessage(text, type = 'support') {
    const container = document.getElementById('tradeup-chat-messages');
    if (!container) return;

    const message = document.createElement('div');
    message.className = `tradeup-chat-message ${type}`;
    message.textContent = String(text ?? '');
    container.appendChild(message);
    container.scrollTop = container.scrollHeight;
}

function getSupportBotReply(message) {
    const text = String(message || '').trim().toLowerCase();

    if (!text) return 'אפשר לכתוב שאלת נושא או תיאור בעיה.';
    if (text.includes('מחיר') || text.includes('הנחה')) {
        return 'ניתן לפנות למוכר לגבי המחיר או לשאול אם יש אפשרות לתיאום.';
    }
    if (text.includes('כתובת') || text.includes('איפה') || text.includes('עיר')) {
        return 'פרטי המיקום מופיעים בפרטי המודעה. מומלץ לא לשתף פרטים אישיים מיותרות.';
    }
    if (text.includes('ביטול') || text.includes('מודעה') || text.includes('מחיקה')) {
        return 'לניהול מודעה ניתן להיכנס לאזור האישי וללחוץ על העריכה או המחיקה.';
    }
    if (text.includes('שלום') || text.includes('היי')) {
        return 'שלום! איך אפשר לעזור לך ב-TradeUp?';
    }
    return 'קיבלתי את ההודעה. לצור קשר ישיר עם המוכר השתמשו בפעולת הצ׳אט או בוואטסאפ.';
}

function initTradeUpChat(ad) {
    const launcher = document.getElementById('tradeup-chat-launcher');
    const panel = document.getElementById('tradeup-chat-panel');
    const closeButton = document.getElementById('tradeup-chat-close');
    console.log('CLOSE BUTTON:', closeButton);
    const form = document.getElementById('tradeup-chat-form');
    const input = document.getElementById('tradeup-chat-input');
    const messages = document.getElementById('tradeup-chat-messages');
    const subtitle = document.getElementById('tradeup-chat-subtitle');
    const title = document.getElementById('tradeup-chat-title');

    if (!launcher || !panel || !closeButton || !form || !input || !messages) return;

    let conversationId = null;
    let unsubscribeMessages = null;
    let directChatEnabled = false;

  function openPanel() {
    panel.hidden = false;
    panel.style.display = 'flex';
    input.focus();
}
const openSellerChatButton = document.getElementById('open-seller-chat');

if (openSellerChatButton) {
    openSellerChatButton.addEventListener('click', () => {
        openPanel();
    });
}
  launcher.addEventListener('click', openPanel);

closeButton.addEventListener('click', (event) => {
    event.preventDefault();
    event.stopPropagation();
    panel.style.setProperty('display', 'none', 'important');
    panel.hidden = true;
});

firebase.auth().onAuthStateChanged(async user => {
    console.log('בדיקת מודעה:', { user: user?.uid, adUserId: ad.userId, isDemo: ad.isDemo, adId: ad.id });
        if (!user || ad.isDemo || !ad.userId || user.uid === ad.userId) {
            title.textContent = 'בוט תמיכה';
            subtitle.textContent = 'מענה אוטומטי ומידע ראשוני';
            directChatEnabled = false;
            messages.innerHTML = '';
appendTradeUpChatMessage('שלום! אני בוט התמיכה של TradeUp. במה אפשר לעזור?', 'support');
            return;
        }

        directChatEnabled = true;
        title.textContent = 'צ׳אט עם המוכר';
        subtitle.textContent = safeText(ad.title || 'מודעה');
        conversationId = [user.uid, ad.userId, String(ad.id)].sort().join('_');

        const conversationRef = db.collection('conversations').doc(conversationId);

        try {
            console.log('בודק שיחה קיימת:', conversationId);
           const existingConversation = await conversationRef.get();
           console.log('משתמש מחובר:', user.uid);
console.log('מזהה מוכר:', ad.userId);
console.log('מזהה מודעה:', ad.id);
console.log('שיחה קיימת:', existingConversation.exists);

if (existingConversation.exists) {
    const data = existingConversation.data();

   console.log('נתוני השיחה:', data);

const validConversation =
    data.adId === String(ad.id) &&
    data.buyerId === user.uid &&
data.sellerId === ad.userId &&
    data.participants.includes(user.uid) &&
    data.participants.includes(ad.userId);


    if (!validConversation) {
        throw new Error('Conversation participants mismatch');
    }

} else {
    await conversationRef.set({
        adId: String(ad.id),
        sellerId: ad.userId,
        buyerId: user.uid,
        participants: [ad.userId, user.uid],
        title: ad.title || '',
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    });
}

            unsubscribeMessages = conversationRef
                .collection('messages')
                .orderBy('createdAt', 'asc')
                .onSnapshot(snapshot => {
                    messages.querySelectorAll('.tradeup-chat-message.real').forEach(node => node.remove());
                    snapshot.forEach(doc => {
                        const data = doc.data();
                        appendTradeUpChatMessage(
                            data.text || '',
                            data.senderId === user.uid ? 'outgoing' : 'incoming'
                        );
                        const last = messages.lastElementChild;
                        if (last) last.classList.add('real');
                    });
                }, () => {
                    directChatEnabled = false;
                    title.textContent = 'בוט תמיכה';
                    subtitle.textContent = 'צ׳אט המוכר אינו זמין כרגע';
                });
        } catch (error) {
            directChatEnabled = false;
            title.textContent = 'בוט תמיכה';
            subtitle.textContent = 'צ׳אט המוכר אינו זמין כרגע';
            console.error('Conversation initialization error:', error);
            console.error('קוד שגיאה:', error.code);
console.error('פרטי שגיאה:', error.message);
        }
    });

    form.addEventListener('submit', async event => {
        event.preventDefault();
        const text = input.value.trim();
        if (!text) return;

        if (!directChatEnabled || !conversationId) {
            appendTradeUpChatMessage(text, 'outgoing');
            input.value = '';
            window.setTimeout(() => {
                appendTradeUpChatMessage(getSupportBotReply(text), 'support');
            }, 300);
            return;
        }

        const user = firebase.auth().currentUser;
        if (!user) {
            appendTradeUpChatMessage('יש להתחבר כדי לשלוח הודעה למוכר.', 'support');
            return;
        }

        try {
            const conversationRef = db.collection('conversations').doc(conversationId);
            const batch = db.batch();
            batch.set(conversationRef.collection('messages').doc(), {
                text,
                senderId: user.uid,
                createdAt: firebase.firestore.FieldValue.serverTimestamp()
            });
            batch.update(conversationRef, {
                updatedAt: firebase.firestore.FieldValue.serverTimestamp()
            });
            await batch.commit();
            input.value = '';
        } catch (error) {
            showTradeUpNotification('לא הצלחנו לשלוח את ההודעה.', 'error');
            console.error('Chat send error:', error);
        }
    });
}

/* ==========================================
   גלריית תמונות בעמוד מוצר
========================================== */

function renderProductGallery(ad) {
    const image = document.getElementById('product-img')
        || document.getElementById('main-product-image');

    if (!image) return;

    const images = getAdImages(ad);
    let currentIndex = 0;
    const imageBox = image.closest('.product-image-box') || image.parentElement;

    image.src = images[0] || 'images/default.jpg';
    image.alt = ad.title || 'תמונת מודעה';

    image.onerror = () => {
        image.onerror = null;
        image.src = 'images/default.jpg';
    };

    const oldGallery = document.getElementById('tradeup-gallery-controls');
    if (oldGallery) oldGallery.remove();

    if (images.length <= 1) return;

    const controls = document.createElement('div');
    controls.id = 'tradeup-gallery-controls';
    controls.className = 'product-gallery-controls';

    const previous = document.createElement('button');
    previous.type = 'button';
    previous.textContent = '❮';
    previous.className = 'arrow product-gallery-arrow';
    previous.setAttribute('aria-label', 'תמונה קודמת');

    const counter = document.createElement('span');
    counter.className = 'product-gallery-counter';
    counter.textContent = `1 / ${images.length}`;

    const next = document.createElement('button');
    next.type = 'button';
    next.textContent = '❯';
    next.className = 'arrow product-gallery-arrow';
    next.setAttribute('aria-label', 'תמונה הבאה');

    function updateImage() {
        image.src = images[currentIndex];
        counter.textContent = `${currentIndex + 1} / ${images.length}`;
    }

    previous.addEventListener('click', () => {
        currentIndex = (currentIndex - 1 + images.length) % images.length;
        updateImage();
    });

    next.addEventListener('click', () => {
        currentIndex = (currentIndex + 1) % images.length;
        updateImage();
    });

    controls.append(previous, counter, next);

    imageBox.appendChild(controls);

    let touchStartX = null;
    imageBox.addEventListener('touchstart', event => {
        touchStartX = event.changedTouches[0].clientX;
    }, { passive: true });
    imageBox.addEventListener('touchend', event => {
        if (touchStartX === null) return;
        const distance = event.changedTouches[0].clientX - touchStartX;
        touchStartX = null;
        if (Math.abs(distance) < 40) return;
        currentIndex = (currentIndex + (distance > 0 ? -1 : 1) + images.length)
            % images.length;
        updateImage();
    }, { passive: true });
}

/* ==========================================
   דף פרטי מודעה
========================================== */

async function initProductPage() {
    const params = new URLSearchParams(window.location.search);
    const id = params.get('id');

    if (!id) return;

    let ad = null;

    if (typeof db !== 'undefined') {
        try {
            const doc = await db.collection('ads').doc(String(id)).get();
            if (doc.exists) {
                ad = { ...doc.data(), id: doc.id };
            }
        } catch (error) {
            console.error('Product ad loading error:', error);
        }
    }

    if (!ad && isLocalDevelopment()) {
        ad = adsData.find(item => String(item.id) === String(id));
    }

    if (!ad) {
        const container = document.querySelector('.product-container');

        if (container) {
            container.textContent =
                'המודעה לא נמצאה. חזור ללוח המודעות.';
        }
        return;
    }

    const setText = (selector, value) => {
        const element = document.querySelector(selector);
        if (element) element.textContent = value ?? 'לא צוין';
    };

    setText('#product-title', ad.title);
    setText('#product-price', formatAdPrice(ad));
    setText('#product-category', getCategoryLabel(ad.category));
    setText('#product-desc', ad.desc);
    setText('#product-description', ad.desc);

    setText('#spec-year', ad.year || 'לא צוין');
    setText('#spec-hand', ad.hand || 'לא צוין');
    setText('#spec-km', ad.km || 'לא צוין');

    renderProductGallery(ad);
    renderProductSpecs(ad);

    const premiumBadge = document.getElementById('product-premium-badge');
    if (premiumBadge) {
        premiumBadge.hidden = ad.isPremium !== true;
    }

    const demo = document.getElementById('demo-badge')
        || document.getElementById('product-demo-label');

    if (demo) {
        demo.hidden = !ad.isDemo;
        demo.textContent = ad.isDemo ? 'מודעת דמה' : '';
    }

    const reportButton = document.getElementById('report-ad-btn');
    if (reportButton) {
        reportButton.addEventListener('click', async () => {
            const user = firebase.auth().currentUser;
            if (!user) {
                showTradeUpNotification('יש להתחבר כדי לדווח על מודעה.', 'error');
                window.location.href = 'login.html';
                return;
            }

            const confirmed = await showTradeUpConfirm(
                'האם לדווח על המודעה כפרסום לא מתאים או חשוד?'
            );
            if (!confirmed) return;

            try {
                await db.collection('reports').add({
                    adId: String(ad.id),
                    adTitle: ad.title || '',
                    adCategory: ad.category || '',
                    reporterId: user.uid,
                    reason: 'סימון משתמש',
                    status: 'open',
                    createdAt: firebase.firestore.FieldValue.serverTimestamp()
                });
                showTradeUpNotification('הדיווח נשלח לבדיקה.', 'success');
                reportButton.disabled = true;
                reportButton.textContent = 'הדיווח נשלח';
            } catch (error) {
                showTradeUpNotification('לא הצלחנו לשלוח את הדיווח.', 'error');
                console.error('Report creation error:', error);
            }
        });
    }

    const favoriteButton = document.getElementById('favorite-ad-btn');
    const favoriteKey = 'tradeup_favorites';
    let favorites = [];

    try {
        const savedFavorites = JSON.parse(localStorage.getItem(favoriteKey) || '[]');
        favorites = Array.isArray(savedFavorites) ? savedFavorites : [];
    } catch (error) {
        favorites = [];
    }

    const adFavoriteId = String(ad.id);

    function updateFavoriteButton() {
        if (!favoriteButton) return;
        const active = favorites.includes(adFavoriteId);
        favoriteButton.classList.toggle('active', active);
        favoriteButton.textContent = active ? '♥ במועדפים' : '♡ מועדפים';
    }

    if (favoriteButton) {
        updateFavoriteButton();
        favoriteButton.addEventListener('click', () => {
            favorites = favorites.includes(adFavoriteId)
                ? favorites.filter(id => id !== adFavoriteId)
                : [...favorites, adFavoriteId];
            localStorage.setItem(favoriteKey, JSON.stringify(favorites));
            updateFavoriteButton();
            showTradeUpNotification(
                favorites.includes(adFavoriteId)
                    ? 'המודעה נשמרה במועדפים.'
                    : 'המודעה הוסרה מהמועדפים.',
                'success'
            );
        });
    }

    const shareButton = document.getElementById('share-ad-btn');
    if (shareButton) {
        shareButton.addEventListener('click', async () => {
            const shareData = {
                title: ad.title || 'מודעה ב-TradeUp',
                text: ad.desc || '',
                url: window.location.href
            };

            try {
                if (navigator.share) {
                    await navigator.share(shareData);
                } else if (navigator.clipboard) {
                    await navigator.clipboard.writeText(window.location.href);
                    showTradeUpNotification('קישור המודעה הועתק.', 'success');
                } else {
                    showTradeUpNotification(window.location.href, 'info');
                }
            } catch (error) {
                if (error.name !== 'AbortError') {
                    showTradeUpNotification('לא הצלחנו לשתף את המודעה.', 'error');
                }
            }
        });
    }

    const whatsapp = document.getElementById('whatsapp-btn');
    if (whatsapp) {
        const phone = getWhatsAppNumber(ad.phone);
        if (phone) {
            const message = encodeURIComponent(
                `שלום, ראיתי את המודעה שלך ב-TradeUp: ${ad.title || ''}`
            );
            whatsapp.href = `https://wa.me/${phone}?text=${message}`;
            whatsapp.target = '_blank';
            whatsapp.rel = 'noopener noreferrer';
            whatsapp.hidden = false;
        } else {
            whatsapp.hidden = true;
        }
    }

    initTradeUpChat(ad);

}

/* ==========================================
   טעינת מודעות מ-Firebase
========================================== */

async function loadAdsFromFirebase() {
    try {
        const snapshot = await db.collection('ads').get();

        const firebaseAds = snapshot.docs
            .filter(doc => doc.data().title && doc.data().category)
            .map(doc => ({
                ...doc.data(),
                id: doc.id
            }));

        firebaseAdsLoaded = firebaseAds;

        const localAds = isLocalDevelopment()
            ? adsData.filter(localAd =>
                localAd.isDemo
                && !firebaseAdsLoaded.some(cloudAd =>
                    String(cloudAd.id) === String(localAd.id)
                )
            )
            : [];

        adsData = [...firebaseAdsLoaded, ...localAds];
        adsData = sortAdsByDate(adsData);
        visibleAdsCount = ADS_PAGE_SIZE;
        applyHomeFilters();

    } catch (error) {
        console.error('Firebase loading error:', error);
        visibleAdsCount = ADS_PAGE_SIZE;
        if (isLocalDevelopment()) {
            adsData = sortAdsByDate(adsData);
            applyHomeFilters();
            return;
        }

        adsData = [];
        const container = document.getElementById('ads-container');
        if (container) {
            const message = document.createElement('p');
            message.className = 'loading-text';
            message.textContent =
                'לא הצלחנו לטעון מודעות כרגע. נסה לרענן את הדף.';
            container.replaceChildren(message);
        }
        updateLoadMoreButton();
    }
}

/* ==========================================
   הפעלת האתר
========================================== */

(async function startTradeUp() {
    refreshAdCategoryFields = initAdCategoryFields();
    initAdImageUpload();
    initSearch();
    initNumberFormatting();
    initCreateAdForm();
    initYearSelect();
    initLogoutButton();

    const loadMoreButton = document.getElementById('load-more-ads');
    if (loadMoreButton) {
        loadMoreButton.addEventListener('click', loadMoreAds);
    }

    if (typeof firebase !== 'undefined' && firebase.auth) {
        firebase.auth().onAuthStateChanged(user => {
            currentUserId = user ? user.uid : null;
        });
    }

    if (document.getElementById('ads-container')) {
        await loadAdsFromFirebase();
    }

     initFavoritesPage();
    initMessagesPage();
    initUnreadMessagesBadge();
    displayMyAds();
    initProductPage();

})();

/* ==========================================
   עריכת מודעה
========================================== */

function initEditAdPage() {
    const form = document.getElementById('edit-ad-form');
    if (!form) return;

    const message = document.getElementById('edit-message');
    const params = new URLSearchParams(window.location.search);
    const adId = params.get('id');

    if (!adId) {
        if (message) message.textContent = 'לא נמצאה מודעה לעריכה';
        return;
    }

    firebase.auth().onAuthStateChanged(async user => {
        console.log('משתמש מחובר UID:', user?.uid);
console.log('בעל המודעה UID:', ad.userId);
console.log('מזהה מודעה:', ad.id);
        if (!user) {
            if (message) message.textContent = 'יש להתחבר כדי לערוך מודעה';
            return;
        }

        try {
            const doc = await db.collection('ads').doc(adId).get();

            if (!doc.exists) {
                if (message) message.textContent = 'המודעה לא נמצאה';
                return;
            }

            const ad = doc.data();

            if (ad.userId !== user.uid) {
                if (message) message.textContent = 'אין לך הרשאה לערוך מודעה זו';
                form.style.display = 'none';
                return;
            }

            const fields = {
                'ad-title': ad.title,
                'ad-price': ad.priceNumber != null
                    ? ad.priceNumber
                    : cleanNumber(ad.price || ''),
                'ad-city': ad.city,
                'ad-model': ad.model,
                'ad-phone': ad.phone,
                'ad-year': ad.year,
                'ad-hand': ad.hand,
                'ad-manufacturer': ad.manufacturer,
                'ad-km': ad.km,
                'ad-engine': ad.engine,
                'ad-hours': ad.hours,
                'ad-drive': ad.drive,
                'ad-rooms': ad.rooms,
                'ad-area': ad.area,
                'ad-floor': ad.floor,
                'ad-property-type': ad.propertyType,
                'ad-neighborhood': ad.neighborhood,
                'ad-condition': ad.condition,
                'ad-product-type': ad.productType,
                'ad-brand': ad.brand,
                'ad-warranty': ad.warranty,
                'ad-furniture-type': ad.furnitureType,
                'ad-dimensions': ad.dimensions,
                'ad-breed': ad.breed,
                'ad-pet-species': ad.petSpecies,
                'ad-pet-age': ad.petAge,
                'ad-pet-gender': ad.petGender,
                'ad-pet-vaccinated': ad.petVaccinated,
                'ad-pet-cage': ad.petCage,
                'ad-pet-details': ad.petDetails,
                'ad-job-type': ad.jobType,
                'ad-desc': ad.desc
            };

            const categoryInput = document.getElementById('ad-category');
            categoryInput.value = ad.category || '';
            refreshAdCategoryFields();

            const subcategoryInput = document.getElementById('ad-subcategory');
            if (ad.subcategory && !Array.from(subcategoryInput.options)
                .some(option => option.value === ad.subcategory)) {
                subcategoryInput.add(new Option(ad.subcategory, ad.subcategory));
            }
            subcategoryInput.value = ad.subcategory || '';

            Object.entries(fields).forEach(([id, value]) => {
                const input = document.getElementById(id);
                if (!input) return;
                const fieldGroup = input.closest('[data-field]');
                if (fieldGroup && fieldGroup.classList.contains('hidden-field')) return;
                input.value = value == null ? '' : String(value);
                if (id === 'ad-price') {
                    const digits = cleanNumber(input.value);
                    input.value = digits
                        ? Number(digits).toLocaleString('en-US')
                        : '';
                } else if (['ad-km', 'ad-engine', 'ad-hours', 'ad-area'].includes(id)) {
                    const digits = cleanNumber(input.value);
                    input.value = digits
                        ? Number(digits).toLocaleString('en-US')
                        : '';
                }
            });

            const imageInput = document.getElementById('ad-image');
            const existingImagePath = normalizeImagePath(ad.image);
            if (ad.image && !Array.from(imageInput.options)
                .some(option => option.value === existingImagePath)) {
                imageInput.add(new Option('תמונה קיימת', existingImagePath));
            }
            imageInput.value = existingImagePath === 'images/default.jpg' ? '' : existingImagePath;
            let retainedImages = getAdImages(ad)
                .filter(path => path !== 'images/default.jpg');
            const existingImagesContainer =
                document.getElementById('existing-ad-images');

            function renderExistingAdImages() {
                if (!existingImagesContainer) return;
                existingImagesContainer.replaceChildren();
                retainedImages.forEach((path, index) => {
                    const item = document.createElement('div');
                    item.className = 'existing-ad-image';
                    const preview = document.createElement('img');
                    preview.src = path;
                    preview.alt = `תמונה קיימת ${index + 1}`;
                    const remove = document.createElement('button');
                    remove.type = 'button';
                    remove.textContent = 'הסר';
                    remove.setAttribute('aria-label', `הסר תמונה ${index + 1}`);
                    remove.addEventListener('click', () => {
                        retainedImages = retainedImages.filter(
                            imagePath => imagePath !== path
                        );
                        if (imageInput.value === path) imageInput.value = '';
                        renderExistingAdImages();
                    });
                    item.append(preview, remove);
                    existingImagesContainer.appendChild(item);
                });
            }

            renderExistingAdImages();

            const licenseInput = document.getElementById('ad-license');
            let privateRecordAccessible = true;
            let privateRecordExists = false;
            try {
                const privateDoc = await db.collection('privateAdData').doc(adId).get();
                privateRecordExists = privateDoc.exists;
                if (privateDoc.exists) {
                    licenseInput.value = privateDoc.data().licenseNumber || '';
                }
            } catch (error) {
                privateRecordAccessible = false;
                licenseInput.disabled = true;
                if (message) {
                    message.textContent =
                        'המודעה נטענה, אך פרטי הרישוי אינם זמינים תחת הרשאות החשבון.';
                }
            }

            form.addEventListener('submit', async event => {
                event.preventDefault();

                const title = getValue('ad-title');
                const city = getValue('ad-city');
                const phone = cleanNumber(getValue('ad-phone'));
                const numericPrice = Number(cleanNumber(getValue('ad-price')));
                const category = getValue('ad-category');
                const licenseNumber = getValue('ad-license');

                if (!title || !city || !getValue('ad-desc')
                    || !Number.isFinite(numericPrice) || numericPrice < 0
                    || !/^0\d{8,9}$/.test(phone)) {
                    if (message) {
                        message.textContent =
                            'יש למלא כותרת, מחיר, עיר, תיאור ומספר טלפון תקין.';
                    }
                    return;
                }

                if (['cars', 'motorcycles', 'scooters', 'atv'].includes(category)
                    && !licenseNumber) {
                    if (message) message.textContent = 'יש להזין מספר רישוי לצורך אימות המודעה.';
                    return;
                }

                const image = getValue('ad-image');
                const uploadInput = document.getElementById('ad-upload');
                const uploadedFiles = [...selectedAdFiles];
                const selectedImages = image && !retainedImages.includes(image)
                    ? [image, ...retainedImages]
                    : [...retainedImages];
                if (uploadedFiles.length + selectedImages.length > 5) {
                    if (message) message.textContent =
                        'ניתן לשמור עד 5 תמונות. הסר תמונות קיימות לפני הוספת תמונות נוספות.';
                    return;
                }
                let uploadedUrls;
                try {
                    uploadedUrls = await uploadSelectedAdImages(
                        uploadedFiles,
                        user.uid,
                        adId
                    );
                } catch (error) {
                    console.error('Ad image upload error:', error);
                    const uploadErrorMessage =
                        'לא הצלחנו להעלות תמונות. בדוק ש-Firebase Storage מופעל ונסה שוב.';
                    if (message) message.textContent = uploadErrorMessage;
                    showTradeUpNotification(uploadErrorMessage, 'error');
                    return;
                }
                const updatedImages = [...uploadedUrls, ...selectedImages].slice(0, 5);
                const updates = {
                    title,
                    category,
                    subcategory: getValue('ad-subcategory'),
                    price: formatNumber(numericPrice) + ' ₪',
                    priceNumber: numericPrice,
                    city,
                    model: getValue('ad-model'),
                    phone,
                    image: updatedImages[0] || '',
                    images: updatedImages,
                    desc: getValue('ad-desc'),
                    year: getValue('ad-year'),
                    hand: getValue('ad-hand'),
                    manufacturer: getValue('ad-manufacturer'),
                    km: cleanNumber(getValue('ad-km')),
                    engine: cleanNumber(getValue('ad-engine')),
                    hours: cleanNumber(getValue('ad-hours')),
                    drive: getValue('ad-drive'),
                    rooms: getValue('ad-rooms'),
                    area: cleanNumber(getValue('ad-area')),
                    floor: getValue('ad-floor'),
                    propertyType: getValue('ad-property-type'),
                    neighborhood: getValue('ad-neighborhood'),
                    condition: getValue('ad-condition'),
                    productType: getValue('ad-product-type'),
                    brand: getValue('ad-brand'),
                    warranty: getValue('ad-warranty'),
                    furnitureType: getValue('ad-furniture-type'),
                    dimensions: getValue('ad-dimensions'),
                    breed: getValue('ad-breed'),
                    petSpecies: getValue('ad-pet-species'),
                    petAge: getValue('ad-pet-age'),
                    petGender: getValue('ad-pet-gender'),
                    petVaccinated: getValue('ad-pet-vaccinated'),
                    petCage: getValue('ad-pet-cage'),
                    petDetails: getValue('ad-pet-details'),
                    jobType: getValue('ad-job-type')
                };

                const submitButton = form.querySelector('button[type="submit"]');
                if (submitButton) submitButton.disabled = true;

                try {
                    const batch = db.batch();
                    batch.update(db.collection('ads').doc(adId), updates);

                    if (privateRecordAccessible) {
                        const privateAdRef = db.collection('privateAdData').doc(adId);

                        if (licenseNumber) {
                            batch.set(privateAdRef, {
                                adId,
                                userId: user.uid,
                                licenseNumber
                            }, { merge: true });
                        } else if (privateRecordExists) {
                            batch.update(privateAdRef, {
                                licenseNumber: firebase.firestore.FieldValue.delete()
                            });
                        }
                    }

                    await batch.commit();
                    if (message) message.textContent = 'השינויים נשמרו בהצלחה!';
                    showTradeUpNotification('המודעה עודכנה בהצלחה.', 'success');

                } catch (error) {
                    console.error('Edit ad error:', error);
                    const uploadError =
                        String(error.code || '').startsWith('storage/');
                    const errorMessage = uploadError
                        ? 'השינויים לא נשמרו כי העלאת התמונות נכשלה. בדוק ש-Firebase Storage מופעל.'
                        : 'לא הצלחנו לשמור את השינויים';
                    if (message) message.textContent = errorMessage;
                    showTradeUpNotification(errorMessage, 'error');
                } finally {
                    if (submitButton) submitButton.disabled = false;
                }
            });

        } catch (error) {
            console.error('Load ad error:', error);
            if (message) message.textContent = 'לא הצלחנו לטעון את המודעה';
        }
    });
}

initEditAdPage();
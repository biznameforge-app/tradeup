// בסיס הנתונים המלא - מחובר ל-localStorage של המחשב
const savedAds = localStorage.getItem('tradeup_ads');
const defaultAds = [
    { id: 1, title: "ימאהה MT-07 שנת 2023", price: "42,000 ₪", category: "motorcycles", image: "images/mt07.jpg", desc: "מצב תצוגה, קילומטראז' נמוך, רישיון A1, שמור בקנאות.", userId: 101, isDemo: true },
    { id: 2, title: "קאוואסאקי Ninja 400 שנת 2022", price: "34,500 ₪", category: "motorcycles", image: "images/ninja.jpg", desc: "יד ראשונה, ללא תאונות, מטופל רק במוסך מורשה, מוכן לכיף.", userId: 106, isDemo: true },
    { id: 3, title: "הונדה CB500X שנת 2021", price: "39,000 ₪", category: "motorcycles", image: "images/honda.jpg", desc: "כלי מושלם לטיולים ויומיום, כולל ארגזים אחוריים ומגן מנוע.", userId: 107, isDemo: true },
    { id: 10, title: "קאן אמ רנאגייד 1000 XMR", price: "64,000 ₪", category: "atv", image: "images/atv.jpg", desc: "כלי מפלצת לשטח, אחרי טיפול גדול, תוספות רבות לנסיעה קשוחה.", userId: 101, isDemo: true },
    { id: 4, title: "ימאהה XMAX 125 שנת 2022", price: "18,500 ₪", category: "scooters", image: "images/xmax.jpg", desc: "שמור מאוד, שימש לנסיעות קצרות בלבד, טיפול גדול נעשה לאחרונה.", userId: 101, isDemo: true },
    { id: 7, title: "סיאט לאון 2012 ידנית", price: "28,000 ₪", category: "cars", image: "images/cars.jpg", desc: "מנוע 1.4 טורבו, שמורה ומטופלת בזמן, קילומטראז' נמוך ושילדה נקייה.", userId: 103, isDemo: true },
    { id: 8, title: "יונדאי איוניק 5 שנת 2023", price: "165,000 ₪", category: "cars", image: "images/hyundai.jpg", desc: "חשמלית מלאה, מגוון תוספות, חוויית נסיעה עתידנית, יד ראשונה.", userId: 110, isDemo: true },
    { id: 12, title: "דירת 4 חדרים למכירה בכרמי גת", price: "1,850,000 ₪", category: "realestate-sell", image: "images/realestate.jpg", desc: "קומה גבוהה, נוף פתוח, מרפסת שמש מפנקת, פינוי גמיש לחלוטין.", userId: 102, isDemo: true },
    { id: 14, title: "דירת שותפים להשכרה בבית שמש", price: "3,200 ₪", category: "realestate-rent", image: "images/apartment.jpg", desc: "משופצת מהיסוד, ממוזגת, קרובה לתחבורה ציבורית ולמרכזי קניות.", userId: 104, isDemo: true },
    { id: 16, title: "סוני פלייסטיישן 5 פרו דיגיטלי", price: "2,400 ₪", category: "electronics", image: "images/ps5.jpg", desc: "הגרסה החדשה! מגיע עם שני שלטים, עובד פיקס, בקופסה המקורית.", userId: 101, isDemo: true },
    { id: 17, title: "אייפון 15 פרו מאקס 256GB", price: "4,200 ₪", category: "electronics", image: "images/iphone.jpg", desc: "צבע טיטניום טבעי, מצב סוללה 95%, ללא שריטה, מגיע עם ערכה מלאה.", userId: 115, isDemo: true },
    { id: 18, title: "ספה פינתית ענקית לסלון", price: "1,200 ₪", category: "furniture", image: "images/furniture.jpg", desc: "צבע אפור כהה, בד רחיץ איכותי, נוחה מאוד, נמכרת עקב מעבר דירה.", userId: 116, isDemo: true },
    { id: 20, title: "אסקי סיבירי גזעי עם תעודות", price: "3,900 ₪", category: "pets", image: "images/husky.jpg", desc: "אסקי סיבירי כלב גזעי עם תעודות כלב טוב ומתחבר עם כולם.", userId: 118, isDemo: true },
    { id: 21, title: "דרושים שליחים עם קטנוע / רכב", price: "12,000 ₪", category: "jobs", image: "images/jobs.jpg", desc: "עבודה מיידית באזור קריית גת והסביבה. שכר גבוה ותנאים מעולים למתאימים.", userId: 119, isDemo: true }
];

let adsData = savedAds ? JSON.parse(savedAds) : defaultAds;

// המשתמש שמחובר כרגע למחשב הזה!
const currentUserId = 101;

function createAdCard(ad, showDeleteBtn = false) {
    const adCard = document.createElement('div');
    adCard.className = 'ad-card';
    adCard.style.cssText = 'background: white; padding: 0; border-radius: 12px; box-shadow: 0 4px 10px rgba(0,0,0,0.05); text-align: right; cursor: pointer; transition: transform 0.2s, box-shadow 0.2s; border: 1px solid #e2e8f0; display: flex; flex-direction: column; overflow: hidden; position: relative;';
    
    const imageFitMode = (ad.category === 'jobs') ? 'contain' : 'cover';
    let demoTagHTML = ad.isDemo ? `<div style="position: absolute; top: 12px; right: 12px; background-color: rgba(15, 23, 42, 0.75); color: #ffffff; padding: 4px 8px; font-size: 11px; font-weight: bold; border-radius: 6px; z-index: 10; pointer-events: none;">"מודעת דמה"</div>` : '';
    
    let deleteBtnHTML = '';
    if (showDeleteBtn) {
        deleteBtnHTML = `
            <button class="delete-ad-btn" data-id="${ad.id}" style="position: absolute; top: 12px; left: 12px; background-color: #ef4444; color: white; border: none; width: 30px; height: 30px; border-radius: 50%; font-size: 14px; font-weight: bold; cursor: pointer; z-index: 20; display: flex; justify-content: center; align-items: center; box-shadow: 0 2px 8px rgba(239, 68, 68, 0.4);">
                ✕
            </button>
        `;
    }
    
    adCard.innerHTML = `
        <div style="width: 100%; height: 200px; background-color: #f8fafc; overflow: hidden; display: flex; justify-content: center; align-items: center; border-bottom: 1px solid #f1f5f9; position: relative;">
            ${demoTagHTML}
            ${deleteBtnHTML}
            <img src="${ad.image}" style="width: 100%; height: 100%; object-fit: ${imageFitMode};" onerror="this.src='https://placehold.co'">
        </div>
        <div style="padding: 15px; flex-grow: 1; display: flex; flex-direction: column; justify-content: space-between;">
            <div>
                <h3 style="font-size: 18px; margin-bottom: 8px; color: #1e3c72; font-weight: bold;">${ad.title}</h3>
                <p style="font-size: 14px; color: #666; margin-bottom: 15px; height: 40px; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical;">${ad.desc}</p>
            </div>
            <div style="font-size: 20px; font-weight: bold; color: #ff4a5a; margin-top: auto;">${ad.price}</div>
        </div>
    `;
    
    adCard.onmouseenter = () => { adCard.style.transform = 'translateY(-5px)'; adCard.style.boxShadow = '0 8px 20px rgba(0,0,0,0.1)'; };
    adCard.onmouseleave = () => { adCard.style.transform = 'translateY(0)'; adCard.style.boxShadow = '0 4px 10px rgba(0,0,0,0.05)'; };
    
    adCard.onclick = (e) => {
        if (e.target.classList.contains('delete-ad-btn')) return;
        window.location.href = `product.html?id=${ad.id}`;
    };
    
    return adCard;
}

function displayHomeAds(ads) {
    const container = document.getElementById('ads-container');
    if (!container) return;
    container.innerHTML = '';
    if (ads.length === 0) { container.innerHTML = '<p class="loading-text">לא נמצאו מודעות מתאימות</p>'; return; }
    // בדף הבית המקורי – נציג את מודעות הדמה כרגיל, משתמש 101 לא יכול למחוק אותן משם
    ads.forEach(ad => container.appendChild(createAdCard(ad, false)));
}

function displayMyAds() {
        const welcomeTitle = document.getElementById('welcome-title');
    if (welcomeTitle) { welcomeTitle.innerText = `שלום, משתמש #${currentUserId}`; }

    const container = document.getElementById('my-ads-container');
    if (!container) return;
    container.innerHTML = '';
    
    // סינון חריף של האזור האישי - מראה רק מודעות של המשתמש המחובר כרגע (101)
    const myAds = adsData.filter(ad => ad.userId === currentUserId);
    if (myAds.length === 0) { container.innerHTML = '<p class="loading-text">עדיין לא פרסמת מודעות</p>'; return; }
    
    myAds.forEach(ad => container.appendChild(createAdCard(ad, true)));
    
    // חסם אבטחה האקרי ברגע המחיקה!
    document.querySelectorAll('.delete-ad-btn').forEach(btn => {
        btn.onclick = (e) => {
            const idToDelete = parseInt(e.target.getAttribute('data-id'));
            const targetAd = adsData.find(ad => ad.id === idToDelete);
            
            // חסם אבטחה: בודק האם ה-userId של המודעה תואם בול למי שמנסה למחוק אותה!
            if (targetAd && targetAd.userId !== currentUserId) {
                alert('🚨 שגיאת אבטחה: אין לך הרשאות למחוק מודעה של משתמש אחר!');
                return;
            }
            
            if (confirm('האם אתה בטוח שברצונך למחוק את המודעה הזו מהלוח?')) {
                adsData = adsData.filter(ad => ad.id !== idToDelete);
                localStorage.setItem('tradeup_ads', JSON.stringify(adsData));
                displayMyAds();
            }
        };
    });
}

function filterCategory(categoryName) {
    if (categoryName === 'all') { displayHomeAds(adsData); } 
    else { displayHomeAds(adsData.filter(ad => ad.category === categoryName)); }
}

// לוגיקת החיפוש המלאה
function initSearch() {
    const searchBtn = document.querySelector('.search-container button');
    const searchInput = document.querySelector('.search-container input');
    if (!searchBtn || !searchInput) return;
    searchBtn.addEventListener('click', () => {
        const query = searchInput.value.trim().toLowerCase();
        if (query === '') { displayHomeAds(adsData); return; }
        displayHomeAds(adsData.filter(ad => ad.title.toLowerCase().includes(query) || ad.desc.toLowerCase().includes(query)));
    });
    searchInput.addEventListener('keypress', (e) => { if (e.key === 'Enter') searchBtn.click(); });
}

// לוגיקת טופס פרסום המודעות המעודכנת - שומרת גם שנתון, יד וקילומטראז'!
window.addEventListener('submit', function(e) {
    const form = document.getElementById('new-ad-form');
    if (!form || e.target !== form) return;
    e.preventDefault();
    
    // קריאת השדות החדשים מהטופס
    const yearVal = document.getElementById('ad-year').value;
    const handVal = document.getElementById('ad-hand').value;
    const kmVal = document.getElementById('ad-km').value;
    const phoneVal = document.getElementById('ad-phone').value;


       const newAd = {
        id: Date.now(),
        title: document.getElementById('ad-title').value,
        price: document.getElementById('ad-price').value + " ₪",
        category: document.getElementById('ad-category').value,
        image: document.getElementById('ad-image').value,
        desc: document.getElementById('ad-desc').value,
        userId: currentUserId,
        isDemo: false,
        year: yearVal ? yearVal : "לא צוין",
        hand: handVal ? (handVal.length === 1 ? '0' + handVal : handVal) : "לא צוין",
        km: kmVal ? kmVal : "לא צוין",
        // שורת הזהב המאובטחת: שומרת את הטלפון חבוי, בלי אותיות או רווחים!
        phone: phoneVal ? phoneVal.replace(/\D/g, '') : "0500000000"
    };

    
    adsData.unshift(newAd);
    localStorage.setItem('tradeup_ads', JSON.stringify(adsData));
    alert('המודעה פורסמה בהצלחה! חוזרים לדף הבית.');
    window.location.href = 'indexTradeUp.html';
});


document.addEventListener('DOMContentLoaded', () => { displayHomeAds(adsData); displayMyAds(); initSearch(); });
// רובוט שמקפיץ פסיקים אוטומטית לפי מיקום הספרות בזמן ההקלדה!
document.addEventListener('DOMContentLoaded', () => {
    const kmInput = document.getElementById('ad-km');
    if (!kmInput) return;

    kmInput.addEventListener('input', (e) => {
        // 1. מנקים פסיקים קודמים כדי לחשב את המספר הנקי
        let value = e.target.value.replace(/,/g, '');
        
        // 2. מונעים הקלדה של אותיות (שרק מספרים ייכנסו)
        value = value.replace(/\D/g, '');
        
        if (!value) {
            e.target.value = '';
            return;
        }
        
        // 3. הופכים למספר ומקפיצים פסיק לפי חוקי האלפים (1,000 או 150,000)
        let formattedValue = Number(value).toLocaleString('he-IL');
        
        // 4. מזריקים חזרה לתוך התיבה בלייב
        e.target.value = formattedValue;
    });
});
// מנגנון פתיחה וסגירה של דפדפת השנתון המותאמת אישית - תמיד למטה!
document.addEventListener('DOMContentLoaded', () => {
    const customSelect = document.getElementById('custom-year-select');
    const optionsBox = document.getElementById('custom-year-options');
    const hiddenInput = document.getElementById('ad-year');
    const selectedText = document.getElementById('selected-year-text');
    
    if (!customSelect || !optionsBox) return;

    // לחיצה פותחת או סוגרת את הרשימה כלפי מטה
    customSelect.addEventListener('click', (e) => {
        e.stopPropagation();
        const isVisible = optionsBox.style.display === 'block';
        optionsBox.style.display = isVisible ? 'none' : 'block';
    });

    // בחירת שנה מתוך האופציות
    document.querySelectorAll('.year-opt').forEach(opt => {
        opt.addEventListener('mouseenter', () => opt.style.backgroundColor = '#f1f5f9');
        opt.addEventListener('mouseleave', () => opt.style.backgroundColor = 'white');
        
        opt.addEventListener('click', (e) => {
            const year = e.target.getAttribute('data-val');
            hiddenInput.value = year; // מעדכן את השדה הנסתר בשביל השמירה
            selectedText.innerText = year; // משנה את הטקסט במסך
            optionsBox.style.display = 'none'; // סוגר את הרשימה
        });
    });

    // סגירת הרשימה אם לוחצים בכל מקום אחר במסך
    document.addEventListener('click', () => {
        optionsBox.style.display = 'none';
    });
});
// קוד הברזל הסופי לשדה היד - מקפיץ אפס בלייב מול העיניים!
window.addEventListener('input', function(e) {
    if (e.target && e.target.id === 'ad-hand') {
        let val = e.target.value;
        // מנקים אותיות אם נכנסו בטעות
        val = val.replace(/\D/g, '');
        // אם הוקלדה ספרה בודדת בין 1 ל-9, שמים אפס מקדימה מיד
        if (val && val.length === 1 && val >= '1' && val <= '9') {
            e.target.value = '0' + val;
        } else {
            e.target.value = val;
        }
    }
});

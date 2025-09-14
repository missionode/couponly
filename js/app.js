import { content } from './data.js';

const DB_NAME = 'couponlyDB';
const PROXIMITY_BUMP = 5;

// --- 1. DATABASE & UTILITY FUNCTIONS ---
function getDB() { return JSON.parse(localStorage.getItem(DB_NAME)) || { users: [], coupons: [] }; }
function saveDB(db) { localStorage.setItem(DB_NAME, JSON.stringify(db)); }
function generateUniqueId(prefix = 'id') { return `${prefix}_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`; }

function getDistance(lat1, lon1, lat2, lon2) {
    if ((!lat1 || !lon1 || !lat2 || !lon2)) return Infinity;
    const R = 6371; // Radius of the Earth in km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
        Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
}

// --- 2. MAIN INITIALIZER ---
document.addEventListener('DOMContentLoaded', () => {
    loadContent();
    initMobileMenu();
    if (document.getElementById('create-coupon-form')) initCreatePage();
    if (document.getElementById('feed-coupons-grid')) initFeedPage();
    if (document.getElementById('qrcode')) initProfilePage();
    if (document.getElementById('qr-reader')) initScannerPage();
});

// --- 3. CORE FUNCTIONS (DEFINED ONLY ONCE) ---

function loadContent() {
    document.querySelectorAll('[data-content]').forEach(el => {
        const key = el.dataset.content;
        if (content[key]) {
            if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') el.placeholder = content[key];
            else el.textContent = content[key];
        }
    });
}

function initMobileMenu() {
    const menuButton = document.getElementById('mobile-menu-button');
    const mobileMenu = document.getElementById('mobile-menu');
    if (menuButton && mobileMenu) {
        menuButton.addEventListener('click', () => mobileMenu.classList.toggle('hidden'));
    }
}

function createImageSelector(grid, urls, hiddenInput, isMultiSelect, currentSelection) {
    urls.forEach(url => {
        const img = document.createElement('img');
        img.src = url;
        img.className = `w-full h-full object-cover rounded-md cursor-pointer border-4 ${isMultiSelect ? 'border-transparent hover:border-amber-200' : 'border-transparent hover:border-sky-200'}`;
        img.addEventListener('click', () => {
            if (isMultiSelect) {
                img.classList.toggle('border-amber-500');
            } else {
                grid.querySelectorAll('img').forEach(i => i.classList.remove('border-sky-500'));
                img.classList.add('border-sky-500');
                if (hiddenInput) hiddenInput.value = url;
            }
        });
        if ((!isMultiSelect && url === currentSelection) || (isMultiSelect && Array.isArray(currentSelection) && currentSelection.includes(url))) {
            img.classList.add(isMultiSelect ? 'border-amber-500' : 'border-sky-500');
            if (!isMultiSelect && hiddenInput) hiddenInput.value = url;
        }
        grid.appendChild(img);
    });
}

function renderUserCoupons(userId, allCoupons) {
    const container = document.getElementById('coupons-list-container');
    const userCoupons = allCoupons.filter(c => c.creatorId === userId);
    container.innerHTML = '';
    if (userCoupons.length === 0) {
        container.innerHTML = '<p class="text-slate-400 mt-4">You have not created any coupons yet.</p>';
        return;
    }
    userCoupons.forEach(coupon => {
        const card = document.createElement('div');
        card.className = 'bg-white p-4 rounded-lg shadow-sm border border-slate-200';
        card.innerHTML = `<img src="${coupon.imageUrl}" alt="${coupon.title}" class="w-full h-32 object-cover rounded-md mb-3"> <h3 class="font-bold text-slate-800">${coupon.title}</h3> <p class="text-sm text-slate-500 line-clamp-2">${coupon.description}</p> <div class="mt-3 text-xs font-mono"> <span class="inline-block bg-${coupon.type === 'offer' ? 'amber' : 'sky'}-100 text-${coupon.type === 'offer' ? 'amber' : 'sky'}-800 px-2 py-1 rounded-full capitalize">${coupon.type}</span> <span class="inline-block bg-slate-100 text-slate-800 px-2 py-1 rounded-full capitalize">${coupon.status}</span> </div> <button class="w-full mt-4 text-sm text-center bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold py-2 rounded-md">Edit</button>`;
        container.appendChild(card);
    });
}

function initProfilePage() {
    const currentUserId = sessionStorage.getItem('currentUserId');
    if (!currentUserId) { alert("No user logged in."); return window.location.href = 'index.html'; }
    let db = getDB();
    let currentUser = db.users.find(user => user.userId === currentUserId);
    if (!currentUser) { alert("User data not found."); return window.location.href = 'index.html'; }

    const pView = { mode: document.getElementById('profile-view-mode'), avatar: document.getElementById('profile-avatar-view'), user: document.getElementById('profile-username-view'), bio: document.getElementById('profile-bio-view') };
    const pEdit = { mode: document.getElementById('profile-edit-mode'), user: document.getElementById('username-input'), bio: document.getElementById('bio-input'), avatarGrid: document.getElementById('avatar-selection-grid'), avatarUrl: document.getElementById('selected-avatar-url') };
    const cView = { section: document.getElementById('creator-profile-section'), mode: document.getElementById('creator-view-mode'), banner: document.getElementById('creator-banner-view'), name: document.getElementById('creator-business-name-view'), gallery: document.getElementById('creator-gallery-view') };
    const cEdit = { mode: document.getElementById('creator-edit-mode'), name: document.getElementById('business-name-input'), bannerGrid: document.getElementById('banner-selection-grid'), bannerUrl: document.getElementById('selected-banner-url'), galleryGrid: document.getElementById('gallery-selection-grid') };

    const renderProfile = () => {
        pView.avatar.src = currentUser.avatarUrl || 'https://picsum.photos/seed/avatar/128';
        pView.user.textContent = currentUser.username || 'New User';
        pView.bio.textContent = currentUser.bio || 'Please add a bio.';
        document.getElementById('user-id-display').textContent = currentUser.userId;
        const qrContainer = document.getElementById('qrcode');
        qrContainer.innerHTML = "";
        new QRCode(qrContainer, { text: currentUser.userId, width: 256, height: 256, colorDark: "#1e293b", colorLight: "#ffffff", correctLevel: QRCode.CorrectLevel.H });
        renderUserCoupons(currentUserId, db.coupons);
        if (currentUser.isCreator) {
            cView.section.classList.remove('hidden');
            cView.banner.src = currentUser.shopBannerUrl || 'https://picsum.photos/seed/banner/800/200';
            cView.name.textContent = currentUser.businessName || 'Business Name Not Set';
            cView.gallery.innerHTML = '';
            const images = currentUser.shopImages && currentUser.shopImages.length > 0 ? currentUser.shopImages : [`https://picsum.photos/seed/g-placeholder1/300`, `https://picsum.photos/seed/g-placeholder2/300`, `https://picsum.photos/seed/g-placeholder3/300`];
            const isPlaceholder = !(currentUser.shopImages && currentUser.shopImages.length > 0);
            images.forEach(imgUrl => {
                const galleryImg = document.createElement('img');
                galleryImg.src = imgUrl;
                galleryImg.className = `aspect-square rounded-lg object-cover ${isPlaceholder ? 'bg-slate-100 opacity-50' : ''}`;
                cView.gallery.appendChild(galleryImg);
            });
        }
    };
    
    const populateProfileEditForm = () => {
        pEdit.user.value = currentUser.username || '';
        pEdit.bio.value = currentUser.bio || '';
        const avatars = Array.from({length:12},(_,i)=>`https://picsum.photos/seed/a${i}/128`);
        pEdit.avatarGrid.innerHTML = '';
        createImageSelector(pEdit.avatarGrid, avatars, pEdit.avatarUrl, false, currentUser.avatarUrl);
    };
    
    const populateCreatorEditForm = () => {
        cEdit.name.value = currentUser.businessName || '';
        const banners = Array.from({length:6},(_,i)=>`https://picsum.photos/seed/b${i}/400/100`);
        cEdit.bannerGrid.innerHTML = '';
        createImageSelector(cEdit.bannerGrid, banners, cEdit.bannerUrl, false, currentUser.shopBannerUrl);
        const galleryImgs = Array.from({length:9},(_,i)=>`https://picsum.photos/seed/g${i}/300`);
        cEdit.galleryGrid.innerHTML = '';
        createImageSelector(cEdit.galleryGrid, galleryImgs, null, true, currentUser.shopImages);
    };

    document.getElementById('edit-profile-btn').addEventListener('click', () => { populateProfileEditForm(); pView.mode.classList.add('hidden'); pEdit.mode.classList.remove('hidden'); });
    document.getElementById('cancel-edit-btn').addEventListener('click', () => { pEdit.mode.classList.add('hidden'); pView.mode.classList.remove('hidden'); });
    pEdit.mode.addEventListener('submit', (e) => {
        e.preventDefault();
        const userIndex = db.users.findIndex(u => u.userId === currentUserId);
        db.users[userIndex] = { ...db.users[userIndex], username: pEdit.user.value.trim(), bio: pEdit.bio.value.trim(), avatarUrl: pEdit.avatarUrl.value || currentUser.avatarUrl };
        saveDB(db);
        currentUser = db.users[userIndex];
        renderProfile();
        pEdit.mode.classList.add('hidden'); pView.mode.classList.remove('hidden');
    });

    if (currentUser.isCreator) {
        document.getElementById('edit-creator-btn').addEventListener('click', () => { populateCreatorEditForm(); cView.mode.classList.add('hidden'); cEdit.mode.classList.remove('hidden'); });
        document.getElementById('cancel-creator-btn').addEventListener('click', () => { cEdit.mode.classList.add('hidden'); cView.mode.classList.remove('hidden'); });
        cEdit.mode.addEventListener('submit', (e) => {
            e.preventDefault();
            const userIndex = db.users.findIndex(u => u.userId === currentUserId);
            const selectedGalleryImgs = Array.from(cEdit.galleryGrid.querySelectorAll('.border-amber-500')).map(img => img.src);
            db.users[userIndex] = { ...db.users[userIndex], businessName: cEdit.name.value.trim(), shopBannerUrl: cEdit.bannerUrl.value || currentUser.shopBannerUrl, shopImages: selectedGalleryImgs };
            saveDB(db);
            currentUser = db.users[userIndex];
            renderProfile();
            cEdit.mode.classList.add('hidden'); cView.mode.classList.remove('hidden');
        });
    }

    document.getElementById('save-qr-button').addEventListener('click', () => {
        const qrCanvas = document.getElementById('qrcode').querySelector('canvas');
        if (qrCanvas) { const link = document.createElement('a'); link.download = `couponly-qr.png`; link.href = qrCanvas.toDataURL('image/png'); link.click(); }
    });

    renderProfile();
}

function initCreatePage() {
    const offerFields = document.getElementById('offer-fields');
    document.querySelectorAll('input[name="coupon-type"]').forEach(radio => radio.addEventListener('change', (e) => offerFields.classList.toggle('hidden', e.target.value !== 'offer')));
    createImageSelector(document.getElementById('image-selection-grid'), ["https://picsum.photos/seed/business/300/200", "https://picsum.photos/seed/service/300/200", "https://picsum.photos/seed/tech/300/200", "https://picsum.photos/seed/food/300/200", "https://picsum.photos/seed/art/300/200"], document.getElementById('selected-image-url'), false, "https://picsum.photos/seed/business/300/200");
    
    const getLocationBtn = document.getElementById('get-location-btn');
    const locationStatus = document.getElementById('location-status');
    const latInput = document.getElementById('latitude');
    const lonInput = document.getElementById('longitude');
    getLocationBtn.addEventListener('click', () => {
        if (!navigator.geolocation) { locationStatus.textContent = "Geolocation is not supported."; return; }
        locationStatus.textContent = "Getting location...";
        navigator.geolocation.getCurrentPosition(
            (position) => {
                latInput.value = position.coords.latitude;
                lonInput.value = position.coords.longitude;
                locationStatus.textContent = `✅ Location captured!`;
                locationStatus.classList.add('text-green-600', 'font-semibold');
            },
            () => { locationStatus.textContent = "Unable to retrieve location. Please enable permissions."; }
        );
    });
    document.getElementById('create-coupon-form').addEventListener('submit', createCoupon);
}

function createCoupon(event) {
    event.preventDefault();
    const currentUserId = sessionStorage.getItem('currentUserId');
    if (!currentUserId) { alert("You must be logged in."); return window.location.href = "index.html"; }
    
    const formData = new FormData(event.target);
    if (!formData.get('latitude') || !formData.get('longitude')) return alert('You must tag the coupon with a location before publishing.');

    let db = getDB();
    const userIndex = db.users.findIndex(u => u.userId === currentUserId);
    let alertMsg = 'Coupon created successfully!';
    if (userIndex > -1 && !db.users[userIndex].isCreator) {
        db.users[userIndex].isCreator = true;
        alertMsg += '\n\nYou are now a Creator! Update your Creator Profile.';
    }

    const couponData = { 
        couponId: generateUniqueId('coupon'), creatorId: currentUserId, title: formData.get('title'), description: formData.get('description'), type: formData.get('coupon-type'), imageUrl: formData.get('selected-image-url'), createdAt: new Date().toISOString(), status: 'active', flags: 0,
        latitude: parseFloat(formData.get('latitude')), longitude: parseFloat(formData.get('longitude'))
    };
    if (couponData.type === 'offer') {
        couponData.expiryDate = formData.get('expiry-date');
        couponData.limit = parseInt(formData.get('usage-count'), 10);
        couponData.uses = 0;
        if (!couponData.expiryDate || !couponData.limit) return alert('Offer coupons require an expiry date and usage limit.');
    }
    db.coupons.push(couponData);
    saveDB(db);
    alert(alertMsg);
    window.location.href = 'profile.html';
}

function initFeedPage() {
    const statusDiv = document.getElementById('feed-status');
    const filtersDiv = document.getElementById('feed-filters');
    const slider = document.getElementById('proximity-slider');
    const sliderValue = document.getElementById('proximity-value');
    let userLocation = null;
    let allCoupons = [];
    const filterAndRender = () => {
        if (!userLocation) return;
        const radius = parseInt(slider.value, 10);
        const nearbyCoupons = allCoupons.filter(coupon => {
            const distance = getDistance(userLocation.latitude, userLocation.longitude, coupon.latitude, coupon.longitude);
            return distance <= radius;
        });
        const db = getDB();
        const userScores = db.users.reduce((acc, user) => ({...acc, [user.userId]: user.proximityScore}), {});
        renderFeedCoupons(nearbyCoupons, userScores);
    };
    slider.addEventListener('input', () => { sliderValue.textContent = `${slider.value} km`; });
    slider.addEventListener('change', filterAndRender);
    if (!navigator.geolocation) { statusDiv.textContent = "Geolocation is not supported."; return; }
    navigator.geolocation.getCurrentPosition(
        (position) => {
            userLocation = { latitude: position.coords.latitude, longitude: position.coords.longitude };
            statusDiv.classList.add('hidden');
            filtersDiv.classList.remove('hidden');
            const db = getDB();
            allCoupons = db.coupons.filter(c => c.status === 'active');
            filterAndRender();
        },
        () => { statusDiv.innerHTML = `<p class="text-red-600">Location access denied. Please enable location permissions.</p>`; }
    );
}

function renderFeedCoupons(coupons, userScores) {
    const grid = document.getElementById('feed-coupons-grid');
    grid.innerHTML = '';
    if (coupons.length === 0) { grid.innerHTML = `<p class="text-slate-500 md:col-span-2 text-center">No coupons found within this distance.</p>`; return; }
    coupons.sort((a,b) => (userScores[b.creatorId]||0) - (userScores[a.creatorId]||0));
    coupons.forEach(coupon => {
        const score = userScores[coupon.creatorId] || 0;
        const card = document.createElement('div');
        card.className = 'bg-white rounded-lg shadow-sm overflow-hidden flex flex-col';
        const useButton = document.createElement('button');
        useButton.className = 'w-full mt-4 bg-sky-500 hover:bg-sky-600 text-white font-semibold py-2 rounded-md';
        useButton.textContent = 'Use Coupon';
        useButton.onclick = () => showCouponModal(coupon);
        const cardBody = document.createElement('div');
        cardBody.className = 'p-4 flex flex-col flex-grow';
        cardBody.innerHTML = `<img src="${coupon.imageUrl}" alt="${coupon.title}" class="w-full h-40 object-cover -m-4 mb-4"> <div class="flex justify-between items-start mb-1"><h3 class="font-bold text-lg text-slate-800">${coupon.title}</h3><span title="Proximity Score" class="flex items-center text-sm font-bold text-amber-500 bg-amber-100 px-2 py-1 rounded-full"><svg class="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20"><path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z"></path></svg>${score}</span></div><p class="text-sm text-slate-600 flex-grow">${coupon.description}</p>`;
        cardBody.appendChild(useButton);
        card.appendChild(cardBody);
        grid.appendChild(card);
    });
}

function showCouponModal(coupon) {
    const modal = document.getElementById('coupon-modal');
    document.getElementById('modal-title').textContent = coupon.title;
    document.getElementById('modal-description').textContent = coupon.description;
    const qrContainer = document.getElementById('modal-qrcode');
    qrContainer.innerHTML = '';
    new QRCode(qrContainer, { text: coupon.couponId, width: 256, height: 256 });
    modal.classList.remove('hidden');
    document.getElementById('modal-close-btn').onclick = () => modal.classList.add('hidden');
}

function initScannerPage() {
    const urlParams = new URLSearchParams(window.location.search);
    const mode = urlParams.get('mode');
    const signupTab = document.getElementById('signup-tab');
    const signinTab = document.getElementById('signin-tab');
    const heading = document.getElementById('scanner-heading');
    const subheading = document.getElementById('scanner-subheading');
    let scanMode = 'signUp'; 
    if (mode === 'validate') {
        if(signupTab) signupTab.parentElement.classList.add('hidden');
        heading.textContent = 'Validate Coupon';
        subheading.textContent = 'Scan the customer\'s coupon QR code to validate it.';
    } else {
        const setActiveTab = (m) => {
            scanMode = m;
            if (m === 'signUp') {
                signupTab.classList.add('bg-sky-500', 'text-white'); signupTab.classList.remove('text-slate-300');
                signinTab.classList.add('text-slate-300'); signinTab.classList.remove('bg-sky-500', 'text-white');
                heading.textContent = 'Scan a Referral Code'; subheading.textContent = "To create your account, scan an existing user's QR code.";
            } else {
                signinTab.classList.add('bg-sky-500', 'text-white'); signinTab.classList.remove('text-slate-300');
                signupTab.classList.add('text-slate-300'); signupTab.classList.remove('bg-sky-500', 'text-white');
                heading.textContent = 'Scan Your QR Code'; subheading.textContent = 'To sign in, scan the QR code you saved from your profile.';
            }
        };
        if(signupTab) signupTab.addEventListener('click', () => setActiveTab('signUp'));
        if(signinTab) signinTab.addEventListener('click', () => setActiveTab('signIn'));
        setActiveTab('signUp');
    }
    const onScanSuccess = (decodedText) => {
        const scanner = new Html5QrcodeScanner("qr-reader");
        scanner.clear();
        const currentMode = urlParams.get('mode') || scanMode;
        if (currentMode === 'validate') {
            validateAndUseCoupon(decodedText);
        } else {
            handleAuthScan(decodedText, currentMode);
        }
    };
    const html5QrcodeScanner = new Html5QrcodeScanner("qr-reader", { fps: 10, qrbox: { width: 250, height: 250 } }, false);
    html5QrcodeScanner.render(onScanSuccess, () => {});
}

function handleAuthScan(scannedId, mode) {
    const db = getDB();
    const userExists = db.users.some(user => user.userId === scannedId);
    if (mode === 'signUp') {
        if (!userExists) return alert("Invalid referral code.");
        const newUser = {
            userId: generateUniqueId('user'), referrerId: scannedId, isFounder: false, proximityScore: 10, createdAt: new Date().toISOString(),
            username: '', bio: '', avatarUrl: '',
            isCreator: false, businessName: '', shopBannerUrl: '', shopImages: []
        };
        db.users.push(newUser);
        saveDB(db);
        sessionStorage.setItem('currentUserId', newUser.userId);
        alert('Sign up successful!'); window.location.href = 'profile.html';
    } else { // signIn
        if (!userExists) return alert("Invalid sign in code.");
        sessionStorage.setItem('currentUserId', scannedId);
        alert(`Welcome back!`); window.location.href = 'profile.html';
    }
}

function validateAndUseCoupon(couponId) {
    const creatorId = sessionStorage.getItem('currentUserId');
    if (!creatorId) {
        alert("You must be logged in as a creator to validate coupons.");
        return window.location.href = 'scanner.html';
    }
    let db = getDB();
    const couponIndex = db.coupons.findIndex(c => c.couponId === couponId);
    if (couponIndex === -1) return alert("Error: Coupon not found.");
    let coupon = db.coupons[couponIndex];
    if (coupon.creatorId !== creatorId) return alert("Error: You can only validate your own coupons.");
    if (coupon.status !== 'active') return alert(`This coupon is no longer active. Status: ${coupon.status}`);
    coupon.uses += 1;
    const creatorIndex = db.users.findIndex(u => u.userId === creatorId);
    if (creatorIndex > -1) {
        db.users[creatorIndex].proximityScore += PROXIMITY_BUMP;
    }
    if (coupon.type === 'offer' && coupon.uses >= coupon.limit) {
        coupon.status = 'used_up';
    }
    db.coupons[couponIndex] = coupon;
    saveDB(db);
    alert(`Coupon Validated!\n\n'${coupon.title}' has been used ${coupon.uses} time(s).\n\nYour Proximity Score increased by ${PROXIMITY_BUMP}!`);
    window.location.href = 'profile.html';
}

// --- 4. GLOBAL WINDOW FUNCTIONS ---
window.getStarted = () => window.location.href = 'scanner.html';
window.handleFounderActivation = function() {
    if ("COUPONLY-BETA" !== document.getElementById("founder-code").value.trim()) return alert("Invalid founder code.");
    const db = getDB();
    if (db.users.length > 0) return alert("A founder account already exists.");
    const founderUser = { userId: generateUniqueId("user"), referrerId: "founder", isFounder: true, proximityScore: 100, createdAt: new Date().toISOString(), username: "Founder", bio: "The first member!", avatarUrl: "https://picsum.photos/seed/a0/128", isCreator: false, businessName: "", shopBannerUrl: "", shopImages: [] };
    db.users.push(founderUser);
    const dummyUser = { userId: generateUniqueId("user"), referrerId: founderUser.userId, isFounder: false, proximityScore: 50, createdAt: new Date().toISOString(), username: "The Barista", bio: "Serving the best coffee in town.", avatarUrl: "https://picsum.photos/seed/a1/128", isCreator: true, businessName: "The Coffee Spot", shopBannerUrl: "https://picsum.photos/seed/b1/400/100", shopImages: ["https://picsum.photos/seed/g1/300", "https://picsum.photos/seed/g2/300"] };
    const dummyCoupon = { couponId: generateUniqueId("coupon"), creatorId: dummyUser.userId, title: "10% Off Coffee", description: "Get a discount on any latte or cappuccino.", type: "offer", imageUrl: "https://picsum.photos/seed/coffee/300/200", createdAt: new Date().toISOString(), status: "active", flags: 0, expiryDate: "2025-12-31", limit: 50, uses: 0, latitude: 8.5241, longitude: 76.9366 }; // Location for Thiruvananthapuram
    db.users.push(dummyUser);
    db.coupons.push(dummyCoupon);
    saveDB(db);
    sessionStorage.setItem("currentUserId", founderUser.userId);
    alert("Founder account activated successfully!");
    window.location.href = "profile.html";
};
window.exportData = () => alert('Exporting data...');
window.importData = () => alert('Importing data...');

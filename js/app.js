const API_URL = "https://openlibrary.org/search.json";
const WORK_DETAIL_URL = "https://openlibrary.org/works/";
const COVER_URL = "https://covers.openlibrary.org/b/id/";


if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker
            .register('/Yagmur-lib/service-worker.js')
            .then(() => console.log('Service Worker Kayıtlı ✅'))
            .catch(err => console.log('Service Worker Hatası:', err));
    });
}


document.addEventListener('DOMContentLoaded', () => {
    const params = new URLSearchParams(window.location.search);
    const workId = params.get('id');

    const bookListContainer = document.getElementById('book-list');
    if (bookListContainer) {
        bookListContainer.innerHTML = '';
        fetchBooks('classic'); 
        loadFavorites();
    }

    const detailContainer = document.getElementById('detail-content');
    if (workId && detailContainer) {
        fetchBookDetail(workId);
    }
});


async function fetchBooks(query) {
    const list = document.getElementById('book-list');
    const loading = document.getElementById('loading');
    if (!list) return;

    if (loading) loading.style.display = 'block';

    if (!navigator.onLine) {
        fallbackToLocalData();
        if (loading) loading.style.display = 'none';
        return;
    }

    try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 5000);

        const response = await fetch(
            `${API_URL}?q=${encodeURIComponent(query)}&limit=12`,
            { signal: controller.signal }
        );

        clearTimeout(timeoutId);

        if (!response.ok) throw new Error("API Hatası");

        const data = await response.json();

        if (!data.docs || data.docs.length === 0) {
            list.innerHTML =
                '<div class="alert alert-warning">Kitap bulunamadı.</div>';
        } else {
            renderBooks(data.docs);
        }
    } catch (error) {
        console.warn("Yedek veriye geçiliyor...");
        fallbackToLocalData();
    } finally {
        if (loading) loading.style.display = 'none';
    }
}


function renderBooks(books) {
    const list = document.getElementById('book-list');
    if (!list) return;

    list.innerHTML = '';

    books.forEach(book => {
        const coverId = book.cover_i || book.cover_id;
        const cover = coverId
            ? `${COVER_URL}${coverId}-M.jpg`
            : 'https://via.placeholder.com/150x225?text=No+Cover';

        const workId = book.key
            ? book.key.replace('/works/', '')
            : '';

        const col = document.createElement('div');
        col.className = 'col-md-6 col-lg-4 mb-4';
        col.innerHTML = `
            <div class="card book-card h-100 border-0 shadow-sm">
                <img src="${cover}" class="card-img-top" style="height:260px; object-fit:cover;">
                <div class="card-body d-flex flex-column">
                    <h6 class="card-title fw-bold text-truncate">${book.title}</h6>
                    <p class="card-text small text-muted">
                        ${book.author_name ? book.author_name[0] : 'Bilinmeyen Yazar'}
                    </p>
                    <div class="mt-auto d-flex justify-content-between">
                        <a href="detail.html?id=${workId}" class="btn btn-sm btn-earth">
                            İncele
                        </a>
                        <button
                            onclick="addToFavorites('${book.title.replace(/'/g, "\\'")}', '${workId}')"
                            class="btn btn-sm btn-outline-secondary">
                            ❤
                        </button>
                    </div>
                </div>
            </div>
        `;
        list.appendChild(col);
    });
}


async function fetchBookDetail(workId) {
    const container = document.getElementById('detail-content');
    const loading = document.getElementById('detail-loading');

    try {
        const cleanId = workId.replace('/works/', '');
        const res = await fetch(`${WORK_DETAIL_URL}${cleanId}.json`);
        if (!res.ok) throw new Error("Detay bulunamadı");

        const data = await res.json();

        let desc = "Açıklama mevcut değil.";
        if (data.description) {
            desc = typeof data.description === 'string'
                ? data.description
                : (data.description.value || desc);
        }

        const cover = (data.covers && data.covers.length > 0)
            ? `${COVER_URL}${data.covers[0]}-L.jpg`
            : 'https://via.placeholder.com/300x450?text=No+Cover';

        container.innerHTML = `
            <div class="col-md-4 mb-4">
                <img src="${cover}" class="img-fluid rounded shadow">
            </div>
            <div class="col-md-8">
                <h1 class="fw-bold">${data.title}</h1>
                <p class="text-muted">İlk Yayın: ${data.first_publish_date || 'Bilinmiyor'}</p>
                <p class="lead">${desc}</p>
            </div>
        `;

        if (loading) loading.style.display = 'none';
    } catch (err) {
        console.error(err);
        if (loading) {
            loading.innerHTML =
                '<div class="alert alert-danger">Detaylar yüklenemedi.</div>';
        }
    }
}


function addToFavorites(title, id) {
    let favs = JSON.parse(localStorage.getItem('nova_favs')) || [];
    if (!favs.find(f => f.id === id)) {
        favs.push({ title, id });
        localStorage.setItem('nova_favs', JSON.stringify(favs));
        alert('❤️ Favorilere eklendi!');
        loadFavorites();
    }
}

function loadFavorites() {
    const favList = document.getElementById('favList');
    if (!favList) return;

    const favs = JSON.parse(localStorage.getItem('nova_favs')) || [];
    favList.innerHTML =
        favs.length === 0
            ? '<p class="small">Boş.</p>'
            : favs.map(f =>
                `<div class="py-1 small border-bottom">
                    <a href="detail.html?id=${f.id}" class="text-dark">${f.title}</a>
                 </div>`
              ).join('');
}


async function fallbackToLocalData() {
    const list = document.getElementById('book-list');
    if (!list) return;

    list.innerHTML = `
        <div class="alert alert-info w-100">
            ⚠️ İnternet yok. Yedek veriler gösteriliyor.
        </div>
    `;

    try {
       
        const res = await fetch('/Yagmur-lib/books.json');

       
        const contentType = res.headers.get("content-type");
        if (!contentType || !contentType.includes("application/json")) {
            throw new Error("JSON yerine başka bir şey geldi.");
        }

        const data = await res.json();
        renderBooks(data.docs);
    } catch (e) {
        console.error("Yerel veri de yüklenemedi.", e);
        list.innerHTML += `
            <div class="alert alert-danger w-100">
                Offline veri yüklenemedi.
            </div>
        `;
    }
}


function searchBooks() {
    const query = document.getElementById('searchInput').value;
    if (query) fetchBooks(query);
}

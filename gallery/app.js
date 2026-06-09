let page = 1;
const limit = 20;
const grid = document.getElementById("gallery-grid");
const trigger = document.getElementById("load-trigger");
const lightbox = document.getElementById("lightbox");
const lightboxImg = document.getElementById("lightbox-img");

async function loadMorePhotos() {
  try {
    const response = await fetch(
      `https://picsum.photos/v2/list?page=${page}&limit=${limit}`,
    );
    if (!response.ok) throw new Error("Lỗi tải ảnh");
    const photos = await response.json();

    if (photos.length === 0) {
      trigger.textContent = "Chết rồi, hết ảnh rồi!";
      return;
    }

    photos.forEach((photo) => {
      const card = document.createElement("div");
      card.className = "photo-card";

      // Sử dụng thuộc tính data-src chuẩn để phục vụ Lazy loading
      const img = document.createElement("img");
      img.setAttribute("data-src", photo.download_url);
      img.alt = photo.author;
      img.onclick = (e) => {
        e.stopPropagation();
        lightboxImg.src = photo.download_url;
        lightbox.classList.remove("hidden");
      };

      card.appendChild(img);
      grid.appendChild(card);
      lazyLoadObserver.observe(img);
    });

    page++;
  } catch (err) {
    console.error(err);
  }
}

// 1. Lazy loading cho từng ảnh bằng IntersectionObserver
const lazyLoadObserver = new IntersectionObserver((entries, observer) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      const img = entry.target;
      img.src = img.getAttribute("data-src");
      observer.unobserve(img);
    }
  });
});

// 2. Infinite scroll kích hoạt khi trigger xuất hiện ở đáy màn hình
const infiniteScrollObserver = new IntersectionObserver(
  (entries) => {
    if (entries[0].isIntersecting) {
      loadMorePhotos();
    }
  },
  { rootMargin: "100px" },
);

infiniteScrollObserver.observe(trigger);

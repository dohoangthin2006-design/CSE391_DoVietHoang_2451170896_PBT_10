const widgets = [
  { name: "Users", url: "https://jsonplaceholder.typicode.com/users?_limit=3" },
  {
    name: "Weather",
    url: "https://api.open-meteo.com/v1/forecast?latitude=21.03&longitude=105.85&current_weather=true",
  },
  { name: "Dog Image", url: "https://dog.ceo/api/breeds/image/random" },
];

async function loadDashboard() {
  const startTime = Date.now();
  document.getElementById("perf-timer").textContent =
    "Đang tải dữ liệu toàn hệ thống...";

  // Đặt trạng thái loading cho từng widget độc lập
  widgets.forEach((_, i) => {
    const w = document.getElementById(`widget-${i}`);
    w.className = "widget";
    w.querySelector(".content").innerHTML =
      '<span class="loading-text">🔄 Đang đồng bộ...</span>';
  });

  // Chạy song song bất đồng bộ bằng Promise.allSettled() bảo vệ hệ thống khỏi crash cục bộ
  const results = await Promise.allSettled(
    widgets.map((w) =>
      fetch(w.url).then((r) => {
        if (!r.ok) throw new Error(`HTTP Error ${r.status}`);
        return r.json();
      }),
    ),
  );

  results.forEach((result, index) => {
    const widgetEl = document.getElementById(`widget-${index}`);
    const contentEl = widgetEl.querySelector(".content");

    if (result.status === "fulfilled") {
      renderWidget(index, result.value, contentEl);
    } else {
      widgetEl.classList.add("error");
      contentEl.innerHTML = `⚠️ Lỗi: ${result.reason.message}`;
    }
  });

  document.getElementById("perf-timer").textContent =
    `Mất khoảng ${Date.now() - startTime}ms để nạp dữ liệu hoàn chỉnh.`;
}

function renderWidget(index, data, container) {
  if (index === 0) {
    // Render Users
    container.innerHTML = `<ul>${data.map((u) => `<li>${u.name}</li>`).join("")}</ul>`;
  } else if (index === 1) {
    // Render Weather
    container.innerHTML = `<p>Nhiệt độ hiện tại: ${data.current_weather.temperature}°C</p>`;
  } else if (index === 2) {
    // Render Dog image
    container.innerHTML = `<img src="${data.message}" style="max-width:100%; max-height:100px; object-fit:contain;">`;
  }
}

document.getElementById("refresh-all").addEventListener("click", loadDashboard);
window.addEventListener("DOMContentLoaded", loadDashboard);

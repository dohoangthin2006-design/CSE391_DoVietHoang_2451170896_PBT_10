# PHIẾU BÀI TẬP 10 — ĐÁP ÁN PHẦN A & C

---

# PHẦN A — KIỂM TRA ĐỌC HIỂU

## Câu A1 — Sync vs Async

### Thứ tự output

```text
1 - Start
4 - End
3 - Promise
6 - Promise 2
2 - Timeout 0ms
7 - Nested timeout
5 - Timeout 100ms
```

### Giải thích

#### 1. Call Stack (Đồng bộ - Sync)

Chạy từ trên xuống dưới:

- In ra `1 - Start`
- Gặp `setTimeout(..., 0)` → callback được đưa sang Web API
- Gặp `Promise.resolve().then(...)` → callback được đưa vào Microtask Queue
- In ra `4 - End`
- Gặp `setTimeout(..., 100)` → callback được đưa sang Web API
- Gặp `Promise.resolve().then(...)` thứ hai → callback được đưa vào Microtask Queue

---

#### 2. Microtask Queue (Ưu tiên cao)

Khi Call Stack trống, Event Loop xử lý toàn bộ Microtask trước:

- In ra `3 - Promise`
- In ra `6 - Promise 2`

Trong callback này xuất hiện thêm:

```javascript
setTimeout(..., 0);
```

Callback mới được đưa vào cuối Macrotask Queue.

---

#### 3. Macrotask Queue

Sau khi Microtask Queue rỗng:

1. Thực thi `Timeout 0ms` đầu tiên

```text
2 - Timeout 0ms
```

2. Thực thi `Nested timeout`

```text
7 - Nested timeout
```

3. Sau khi đủ 100ms:

```text
5 - Timeout 100ms
```

---

## Câu A2 — Fetch API

### 1. `await fetch(...)` trả về gì? Tại sao cần `await`?

`fetch()` trả về một Promise chứa đối tượng `Response`.

Cần `await` để:

- Chờ Promise hoàn thành
- Lấy trực tiếp đối tượng `Response`
- Tránh phải xử lý Promise thủ công bằng `.then()`

---

### 2. `response.ok` khi nào bằng `false`?

`response.ok` bằng `false` khi HTTP Status Code nằm ngoài khoảng:

```text
200 → 299
```

Ví dụ:

| Status | Ý nghĩa               |
| ------ | --------------------- |
| 401    | Unauthorized          |
| 404    | Not Found             |
| 500    | Internal Server Error |

---

### 3. Tại sao `response.json()` cần `await` lần nữa?

Vì:

- Dữ liệu trả về được truyền dưới dạng Stream
- `response.json()` phải đọc toàn bộ dữ liệu
- Sau đó parse JSON thành object JavaScript

Quá trình này bất đồng bộ nên tiếp tục trả về Promise.

```javascript
const data = await response.json();
```

---

### 4. `try...catch` bắt được những lỗi gì?

#### Lỗi mạng (Network Error)

Ví dụ:

- Mất Internet
- Sai domain
- DNS lỗi

#### Lỗi chủ động ném ra

```javascript
throw new Error(...)
```

Ví dụ:

- 404
- 500
- 401

#### Lỗi parse JSON

Ví dụ:

```javascript
response.json();
```

nhưng server trả về:

```text
Hello World
```

thay vì JSON hợp lệ.

---

## Câu A3 — Promise States

### Sơ đồ 3 trạng thái của Promise

```text
+-------------------+
|      PENDING      |
|   (Đang chờ xử lý)|
+---------+---------+
          |
   +------+------+
   |             |
   v             v

+--------------------+   +--------------------+
|     FULFILLED      |   |      REJECTED      |
| (Thành công .then) |   | (Thất bại .catch)  |
+--------------------+   +--------------------+
```

### Callback Hell là gì?

Callback Hell (Pyramid of Doom) là tình trạng nhiều callback lồng nhau quá sâu:

```javascript
a(function () {
  b(function () {
    c(function () {
      d(function () {});
    });
  });
});
```

Hậu quả:

- Khó đọc
- Khó bảo trì
- Khó xử lý lỗi

---

# PHẦN C — PHÂN TÍCH

## Câu C1 — Error Handling Strategy

### 1. Network Errors

**Giải pháp**

- Bắt lỗi trong `catch`
- Hiển thị thông báo mất kết nối
- Chặn submit liên tục
- Lưu tạm dữ liệu vào:
  - `localStorage`
  - `IndexedDB`

- Tự động gửi lại khi có mạng:

```javascript
window.addEventListener("online", () => {
  // Retry request
});
```

---

### 2. API Errors (404, 500, 429)

#### 404 — Not Found

- Hiển thị trang sản phẩm không tồn tại
- Thông báo sản phẩm đã bị gỡ

#### 500 — Internal Server Error

Hiển thị:

```text
Hệ thống đang bảo trì đột xuất.
Vui lòng thử lại sau ít phút.
```

#### 429 — Too Many Requests

- Disable nút gửi
- Đọc header `Retry-After`
- Chờ hết thời gian mới cho gửi tiếp

---

### 3. Timeout Pattern

Sử dụng:

- `Promise.race()`
- `AbortController`

để hủy request sau 10 giây.

```javascript
async function fetchWithTimeout(url, options = {}, ms = 10000) {
  const controller = new AbortController();

  const id = setTimeout(() => {
    controller.abort();
  }, ms);

  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
    });

    clearTimeout(id);
    return response;
  } catch (error) {
    clearTimeout(id);

    if (error.name === "AbortError") {
      throw new Error(`Yêu cầu bị hủy do timeout quá ${ms}ms`);
    }

    throw error;
  }
}
```

---

### 4. Retry Logic

Tự động thử lại tối đa 3 lần nếu lỗi mạng.

```javascript
async function fetchWithRetry(url, options = {}, maxRetries = 3) {
  for (let i = 0; i < maxRetries; i++) {
    try {
      const res = await fetch(url, options);

      if (res.ok) {
        return res;
      }
    } catch (err) {
      const isLastAttempt = i === maxRetries - 1;

      if (isLastAttempt) {
        throw new Error(`Đã thử ${maxRetries} lần nhưng vẫn thất bại`);
      }

      console.warn(`Lần thử ${i + 1} thất bại. Đang thử lại...`);

      await new Promise((resolve) => setTimeout(resolve, 1000));
    }
  }
}
```

---

## Câu C2 — Promise.all vs Promise.allSettled vs Promise.race vs Promise.any

| Method                 | Resolve khi nào?            | Reject khi nào?                       | Use Case               |
| ---------------------- | --------------------------- | ------------------------------------- | ---------------------- |
| `Promise.all()`        | Tất cả Promise thành công   | Chỉ cần 1 Promise thất bại            | Checkout đơn hàng      |
| `Promise.allSettled()` | Tất cả Promise hoàn thành   | Không bao giờ reject                  | Dashboard nhiều widget |
| `Promise.race()`       | Promise đầu tiên hoàn thành | Promise đầu tiên hoàn thành là reject | Timeout                |
| `Promise.any()`        | Promise đầu tiên thành công | Tất cả Promise đều thất bại           | CDN / Server dự phòng  |

---

### Ví dụ `Promise.all()`

```javascript
Promise.all([
  fetch("/api/user/info").then((r) => r.json()),
  fetch("/api/cart/items").then((r) => r.json()),
])
  .then(([user, items]) => {
    console.log(`Checkout cho ${user.name}`);
  })
  .catch((err) => {
    console.error("Không thể thanh toán", err);
  });
```

---

### Ví dụ `Promise.allSettled()`

```javascript
Promise.allSettled([
  fetch("/api/analytics/google", {
    method: "POST",
  }),
  fetch("/api/analytics/facebook", {
    method: "POST",
  }),
]).then((results) => {
  results.forEach((res, i) => {
    console.log(`Nền tảng ${i}: ${res.status}`);
  });
});
```

---

### Ví dụ `Promise.race()`

```javascript
const downloadTask = fetch("/large-video.mp4");

const timeoutTask = new Promise((_, reject) =>
  setTimeout(() => reject(new Error("Quá hạn tải")), 5000),
);

Promise.race([downloadTask, timeoutTask])
  .then(() => {
    console.log("Tải thành công");
  })
  .catch((err) => {
    console.error(err.message);
  });
```

---

### Ví dụ `Promise.any()`

```javascript
Promise.any([
  fetch("https://asia-east.api.com/config").then((r) => r.json()),

  fetch("https://asia-southeast.api.com/config").then((r) => r.json()),
])
  .then((config) => {
    console.log("Đã nhận cấu hình:", config);
  })
  .catch(() => {
    console.error("Tất cả server đều lỗi");
  });
```

// Đường dẫn gốc của API (Lấy từ launchSettings.json của ASP.NET Core Project)
const API_URL = "http://localhost:5077/api/books";

// Quản lý trạng thái Form (Lưu sách mới / Cập nhật sách cũ)
let isEditMode = false;

// Đăng ký sự kiện khi tải trang xong
document.addEventListener("DOMContentLoaded", () => {
    // 1. Tải danh sách sách
    loadBooks();
    
    // 2. Lắng nghe sự kiện submit của Form nhập liệu
    const form = document.getElementById("bookForm");
    form.addEventListener("submit", (e) => {
        e.preventDefault();
        handleFormSubmit();
    });
});

/**
 * Hiển thị thông báo góc màn hình dạng Toast alert chuyên nghiệp
 * @param {string} message Nội dung thông báo
 * @param {boolean} isSuccess Trạng thái thành công hay thất bại
 */
function showNotification(message, isSuccess = true) {
    const alertEl = document.getElementById("customAlert");
    const msgEl = document.getElementById("customAlertMessage");
    
    if (isSuccess) {
        alertEl.className = "alert alert-toast alert-success d-flex align-items-center";
        alertEl.querySelector("i").className = "bi bi-check-circle-fill text-success fs-5 me-2.5";
    } else {
        alertEl.className = "alert alert-toast alert-danger d-flex align-items-center";
        alertEl.querySelector("i").className = "bi bi-exclamation-triangle-fill text-danger fs-5 me-2.5";
    }
    
    msgEl.innerText = message;
    alertEl.style.display = "flex";
    
    // Tự động ẩn thông báo sau 3 giây
    setTimeout(() => {
        alertEl.style.display = "none";
    }, 3000);
}

/**
 * [GET] Tải toàn bộ danh sách sách từ API
 */
async function loadBooks() {
    const tableBody = document.getElementById("booksTableBody");
    const countBadge = document.getElementById("bookCount");
    
    try {
        const response = await fetch(API_URL);
        if (!response.ok) {
            throw new Error(`Không thể lấy danh sách sách: ${response.statusText}`);
        }
        
        const books = await response.json();
        
        // Cập nhật số lượng sách lên badge tiêu đề
        countBadge.innerText = `${books.length} cuốn`;
        
        renderBooksTable(books);
    } catch (error) {
        console.error(error);
        countBadge.innerText = "0 cuốn";
        tableBody.innerHTML = `
            <tr>
                <td colspan="6" class="text-center text-danger py-4">
                    <i class="bi bi-exclamation-octagon-fill fs-3 d-block mb-2 text-danger"></i>
                    <strong>Không kết nối được tới server Web API!</strong><br>
                    <span class="small text-muted">Vui lòng kiểm tra chắc chắn API đang chạy tại: <a href="${API_URL}" target="_blank" class="text-primary">${API_URL}</a></span>
                </td>
            </tr>
        `;
    }
}

/**
 * Hiển thị dữ liệu JSON sách vào thẻ HTML <tbody>
 */
function renderBooksTable(books) {
    const tableBody = document.getElementById("booksTableBody");
    
    if (books.length === 0) {
        tableBody.innerHTML = `
            <tr>
                <td colspan="6" class="text-center text-muted py-5">
                    <i class="bi bi-inbox fs-2 d-block mb-2 text-secondary"></i>
                    Thư viện hiện tại chưa có cuốn sách nào.
                </td>
            </tr>
        `;
        return;
    }
    
    tableBody.innerHTML = books.map(book => `
        <tr>
            <td><code>#${book.id}</code></td>
            <td class="fw-semibold text-dark">${escapeHtml(book.title)}</td>
            <td>${book.author ? escapeHtml(book.author) : '<em class="text-muted">Chưa cập nhật</em>'}</td>
            <td class="text-dark fw-semibold">${formatCurrency(book.price)}</td>
            <td>
                <span class="badge-category">${book.category ? escapeHtml(book.category) : 'Khác'}</span>
            </td>
            <td class="text-center">
                <div class="d-flex justify-content-center gap-1.5">
                    <button class="btn-action-view border-0" onclick="viewBook(${book.id})" title="Xem chi tiết">
                        <i class="bi bi-eye-fill"></i> Xem
                    </button>
                    <button class="btn-action-edit border-0" onclick="editBook(${book.id})" title="Sửa thông tin">
                        <i class="bi bi-pencil-square"></i> Sửa
                    </button>
                    <button class="btn-action-delete border-0" onclick="deleteBook(${book.id})" title="Xóa sách">
                        <i class="bi bi-trash-fill"></i> Xóa
                    </button>
                </div>
            </td>
        </tr>
    `).join("");
}

/**
 * Xử lý sự kiện lưu Form (Thêm mới hoặc Cập nhật)
 */
async function handleFormSubmit() {
    const form = document.getElementById("bookForm");
    
    // Kích hoạt hiển thị lỗi của Bootstrap nếu form không hợp lệ
    if (!form.checkValidity()) {
        form.classList.add("was-validated");
        return;
    }
    
    const id = document.getElementById("bookId").value;
    const title = document.getElementById("title").value.trim();
    const author = document.getElementById("author").value.trim();
    const price = parseFloat(document.getElementById("price").value) || 0;
    const category = document.getElementById("category").value;
    
    const bookData = {
        title: title,
        author: author || null,
        price: price,
        category: category || null
    };

    if (isEditMode) {
        bookData.id = parseInt(id);
        await updateBook(id, bookData);
    } else {
        await addBook(bookData);
    }
}

/**
 * [POST] Thêm cuốn sách mới
 */
async function addBook(bookData) {
    try {
        const response = await fetch(API_URL, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(bookData)
        });

        if (!response.ok) {
            const errData = await response.json();
            throw new Error(errData.title || "Có lỗi xảy ra khi thêm sách mới.");
        }

        showNotification("Thêm sách mới vào thư viện thành công!");
        resetForm();
        await loadBooks();
    } catch (error) {
        console.error(error);
        showNotification(error.message, false);
    }
}

/**
 * [DELETE] Xóa sách khỏi database
 */
async function deleteBook(id) {
    if (!confirm(`Bạn có chắc chắn muốn xóa cuốn sách có Mã số #${id} này không?`)) {
        return;
    }
    
    try {
        const response = await fetch(`${API_URL}/${id}`, {
            method: "DELETE"
        });

        if (!response.ok) {
            throw new Error("Lỗi khi xóa cuốn sách này.");
        }

        showNotification("Xóa sách thành công!");
        
        // Nếu sách đang sửa trùng với sách bị xóa thì reset form về trống
        if (isEditMode && document.getElementById("bookId").value == id) {
            resetForm();
        }
        
        await loadBooks();
    } catch (error) {
        console.error(error);
        showNotification(error.message, false);
    }
}

/**
 * [GET] Lấy chi tiết sách từ API và hiển thị lên Modal
 */
async function viewBook(id) {
    try {
        const response = await fetch(`${API_URL}/${id}`);
        if (!response.ok) {
            throw new Error("Không thể lấy chi tiết cuốn sách này.");
        }
        
        const book = await response.json();
        
        // Gán dữ liệu vào các thẻ trong Modal
        document.getElementById("viewBookId").innerText = `#${book.id}`;
        document.getElementById("viewBookTitle").innerText = book.title;
        document.getElementById("viewBookAuthor").innerText = book.author || "Chưa cập nhật";
        document.getElementById("viewBookPrice").innerText = formatCurrency(book.price);
        document.getElementById("viewBookCategory").innerText = book.category || "Khác";
        
        // Kích hoạt hiển thị Bootstrap Modal
        const modalEl = document.getElementById('viewBookModal');
        const modal = bootstrap.Modal.getOrCreateInstance(modalEl);
        modal.show();
    } catch (error) {
        console.error(error);
        showNotification(error.message, false);
    }
}

/**
 * [GET] Lấy chi tiết sách đưa lên form để chuẩn bị sửa
 */
async function editBook(id) {
    try {
        const response = await fetch(`${API_URL}/${id}`);
        if (!response.ok) {
            throw new Error("Không thể lấy thông tin chi tiết sách.");
        }

        const book = await response.json();
        
        // Gán dữ liệu vào các ô nhập liệu
        document.getElementById("bookId").value = book.id;
        document.getElementById("title").value = book.title;
        document.getElementById("author").value = book.author || "";
        document.getElementById("price").value = book.price;
        document.getElementById("category").value = book.category || "";
        
        // Chuyển form sang trạng thái Cập Nhật
        isEditMode = true;
        document.getElementById("formHeader").innerHTML = '<i class="bi bg-warning-subtle text-warning-emphasis p-1.5 rounded-3 bi-pencil-square me-2 fs-5"></i>Cập nhật thông tin sách';
        
        const btnSubmit = document.getElementById("btnSubmit");
        btnSubmit.className = "btn btn-warning text-dark fw-bold";
        btnSubmit.innerHTML = 'Cập nhật thông tin';
        
        document.getElementById("btnCancel").classList.remove("d-none");
        
        // Cuộn màn hình về phía Form trên các giao diện điện thoại
        document.getElementById("bookForm").scrollIntoView({ behavior: 'smooth' });
    } catch (error) {
        console.error(error);
        showNotification(error.message, false);
    }
}

/**
 * [PUT] Cập nhật thông tin sách
 */
async function updateBook(id, bookData) {
    try {
        const response = await fetch(`${API_URL}/${id}`, {
            method: "PUT",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(bookData)
        });

        if (!response.ok) {
            throw new Error("Lỗi khi gửi yêu cầu cập nhật sách.");
        }

        showNotification("Cập nhật thông tin sách thành công!");
        resetForm();
        await loadBooks();
    } catch (error) {
        console.error(error);
        showNotification(error.message, false);
    }
}

/**
 * Trở lại trạng thái nhập liệu ban đầu
 */
function resetForm() {
    const form = document.getElementById("bookForm");
    form.reset();
    form.classList.remove("was-validated");
    document.getElementById("bookId").value = "";
    
    isEditMode = false;
    document.getElementById("formHeader").innerHTML = '<i class="bi bi-journal-plus text-primary fs-5 me-2"></i>Nhập thông tin sách';
    
    const btnSubmit = document.getElementById("btnSubmit");
    btnSubmit.className = "btn btn-primary";
    btnSubmit.innerHTML = 'Lưu thông tin sách';
    
    document.getElementById("btnCancel").classList.add("d-none");
}

// Hàm mã hóa chống tấn công XSS
function escapeHtml(str) {
    return str
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

// Định dạng tiền tệ Việt Nam VNĐ (ví dụ: 120.000 đ)
function formatCurrency(value) {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(value);
}

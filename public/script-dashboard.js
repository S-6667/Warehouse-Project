window.onload = () => {
    loadProducts();
    loadStocks();
};

// ===== TOAST =====
function showToast(message, type = "success") {
    const toast = document.getElementById("toast");
    toast.innerText = message;
    toast.style.background =
        type === "success" ? "#28a745" : "#dc3545";
    toast.classList.add("show");
    setTimeout(() => {
        toast.classList.remove("show");
    }, 2500);
}

// ===== LOAD PRODUCTS =====
async function loadProducts() {

    const res = await fetch("/products", {
        credentials: "include"
    });

    const products = await res.json();

    const select = document.getElementById("productSelect");
    select.innerHTML = "<option value=''>Select Product</option>";

    products.forEach(p => {
        select.innerHTML += `<option value="${p.id}">${p.name}</option>`;
    });
}

// ===== ADD PRODUCT =====
async function addProduct() {

    const name = document.getElementById("productName").value.trim();
    const price = document.getElementById("productPrice").value.trim();

    if (!name || !price) {
        showToast("Enter all fields ❌", "error");
        return;
    }

    const res = await fetch("/add-product", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, price })
    });

    if (!res.ok) {
        showToast("Error adding product ❌", "error");
        return;
    }

    showToast("Product added ✅");
    document.getElementById("productName").value = "";
    document.getElementById("productPrice").value = "";
    loadProducts();
}

// ===== ADD STOCK =====
async function addStock() {

    const product_id = document.getElementById("productSelect").value;
    const quantity = document.getElementById("stockQuantity").value.trim();
    const location = document.getElementById("stockLocation").value.trim();

    if (!product_id || !quantity || !location) {
        showToast("Enter all fields ❌", "error");
        return;
    }

    const res = await fetch("/add-stock", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ product_id, quantity, location })
    });

    if (!res.ok) {
        showToast("Error adding stock ❌", "error");
        return;
    }

    showToast("Stock added ✅");
    document.getElementById("productSelect").value = "";
    document.getElementById("stockQuantity").value = "";
    document.getElementById("stockLocation").value = "";
    loadStocks();
}

// ===== LOAD STOCKS =====
async function loadStocks() {

    const res = await fetch("/stocks", {
        credentials: "include"
    });

    const stocks = await res.json();
    displayStocks(stocks);
}

// ===== DISPLAY STOCKS =====
function displayStocks(stocks) {

    const container = document.getElementById("itemsContainer");
    container.innerHTML = "";

    stocks.forEach(stock => {
        container.innerHTML += `
<div class="item">
<h3>${stock.name}</h3>
<p><strong>Price:</strong> $${stock.price}</p>
<p><strong>Location:</strong> ${stock.location}</p>
<p><strong>Quantity:</strong> ${stock.quantity}</p>
<button onclick="editStock(${stock.id})">✏️ Edit</button>
<button onclick="deleteStock(${stock.id})">🗑️ Delete</button>
</div>
`;
    });
}

// ===== SEARCH STOCK =====
function searchStock() {
    const searchTerm = document.getElementById("searchInput").value.toLowerCase();

    const items = document.querySelectorAll(".item");

    items.forEach(item => {
        const text = item.innerText.toLowerCase();
        item.style.display = text.includes(searchTerm) ? 
"grid" : "none";
    });
}

// ===== EDIT STOCK =====
async function editStock(id) {
    const newQuantity = prompt("Enter new quantity (or press OK to skip):");
    const newLocation = prompt("Enter new location (or press OK to skip):");

    if (!newQuantity && !newLocation) {
        showToast("No changes made ℹ️");
        return;
    }

    const updateData = {};
    if (newQuantity) updateData.quantity = newQuantity;
    if (newLocation) updateData.location = newLocation;

    const res = await fetch(`/update-stock/${id}`, {
        method: "PUT",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updateData)
    });

    if (!res.ok) {
        showToast("Error updating stock ❌", "error");
        return;
    }

    showToast("Stock updated ✅");
    loadStocks();
}

// ===== DELETE STOCK =====
async function deleteStock(id) {
    if (!confirm("Deleting this stock. Are you sure?")) return;

    const res = await fetch(`/delete-stock/${id}`, {
        method: "DELETE",
        credentials: "include"
    });

    if (!res.ok) {
        showToast("Error deleting stock ❌", "error");
        return;
    }

    showToast("Stock deleted ✅");
    loadStocks();
}

// ===== LOGOUT =====
async function logout() {
    const res = await fetch("/logout", {
        method: "POST",
        credentials: "include"
    });

    if (res.ok) {
        showToast("Logged out ✅");
        setTimeout(() => {
            window.location = "/";
        }, 1000);
    }
}

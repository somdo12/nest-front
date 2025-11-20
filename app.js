// ⚙️ Configuration
const API_BASE_URL = 'http://localhost:3000';
const USE_JSON_FORMAT = true; // เปลี่ยนเป็น true เพราะ API ต้องการ JSON
let authToken = localStorage.getItem('authToken') || null;
let isLoadingProducts = false;
let productsLoaded = false;

// ========================================
// Tab Management
// ========================================
function showTab(tabName) {
    // Remove active class from all tabs and tab contents
    document.querySelectorAll('.tab-content').forEach(tab => {
        tab.classList.remove('active');
    });
    document.querySelectorAll('.tab').forEach(tab => {
        tab.classList.remove('active');
    });

    // Add active class to selected tab
    document.getElementById(`${tabName}-tab`).classList.add('active');
    event.target.classList.add('active');
}

// ========================================
// Products Management
// ========================================
async function loadProducts() {
    if (isLoadingProducts) {
        console.log('⏳ Already loading products, skipping...');
        return;
    }

    isLoadingProducts = true;

    const loadingEl = document.getElementById('products-loading');
    const listEl = document.getElementById('products-list');
    const errorEl = document.getElementById('products-error');

    // Show loading state
    loadingEl.style.display = 'block';
    errorEl.style.display = 'none';
    listEl.innerHTML = '';

    try {
        const response = await fetch(`${API_BASE_URL}/products`, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
            }
        });

        const textResponse = await response.text();
        let products = JSON.parse(textResponse);

        if (!response.ok) {
            throw new Error(products.message || `HTTP error! status: ${response.status}`);
        }

        loadingEl.style.display = 'none';

        // Handle different response formats
        if (!Array.isArray(products)) {
            if (products.data && Array.isArray(products.data)) {
                products = products.data;
            }
        }

        // Display empty state
        if (products.length === 0) {
            listEl.innerHTML = '<p style="text-align: center; color: #999; padding: 40px;">No products found. Create one!</p>';
            return;
        }

        // Render products
        renderProducts(products, listEl);

    } catch (error) {
        handleLoadError(error, loadingEl, errorEl);
    } finally {
        setTimeout(() => {
            isLoadingProducts = false;
        }, 1000);
    }
}

function renderProducts(products, listEl) {
    products.forEach(product => {
        const productCard = createProductCard(product);
        listEl.appendChild(productCard);
    });
}

function createProductCard(product) {
    const productCard = document.createElement('div');
    productCard.className = 'product-card';

    // Handle image URL
    const imageUrl = getProductImageUrl(product);
    const img = createProductImage(imageUrl, product);

    // Create product info
    const productInfo = document.createElement('div');
    productInfo.className = 'product-info';
    productInfo.innerHTML = `
        <div class="product-name">${product.name || 'Unnamed Product'}</div>
        <div class="product-price">${(product.price || 0).toLocaleString()}</div>
        <div class="product-stock">Stock: ${product.stock || 0}</div>
        ${product.description ? `<p style="color: #666; font-size: 14px; margin-top: 8px;">${product.description}</p>` : ''}
        <div class="product-actions">
            <button class="btn-edit" onclick='openEditModal(${JSON.stringify(product)})'>✏️ Edit</button>
            <button class="btn-delete" onclick="deleteProduct('${product.id || product._id}')">🗑️ Delete</button>
        </div>
    `;

    productCard.appendChild(img);
    productCard.appendChild(productInfo);

    return productCard;
}

function getProductImageUrl(product) {
    if (product.image) {
        return `${API_BASE_URL}/uploads/images/${product.image}`;
    } else if (product.imageUrl) {
        return product.imageUrl;
    }
    return 'https://via.placeholder.com/280x200?text=No+Image';
}

function createProductImage(imageUrl, product) {
    const img = document.createElement('img');
    img.src = imageUrl;
    img.alt = product.name || 'Product';
    img.className = 'product-image';

    // Add error handler only for real images
    if (product.image || product.imageUrl) {
        img.onerror = function () {
            this.onerror = null; // Prevent infinite loop
            this.src = 'https://via.placeholder.com/280x200?text=Image+Not+Found';
        };
    }

    return img;
}

function handleLoadError(error, loadingEl, errorEl) {
    loadingEl.style.display = 'none';
    errorEl.style.display = 'block';
    errorEl.innerHTML = `
        <strong>❌ Error loading products:</strong><br>
        ${error.message}<br><br>
        <button onclick="loadProducts()" style="margin-top: 10px;">🔄 Try Again</button>
    `;
    console.error('❌ Error:', error);
}

// ========================================
// Create Product
// ========================================
async function createProduct(event) {
    event.preventDefault();

    const elements = getCreateProductElements();
    resetCreateProductUI(elements);

    const submitBtn = event.target.querySelector('button[type="submit"]');
    submitBtn.disabled = true;
    submitBtn.textContent = 'Creating...';

    try {
        const formData = buildProductFormData();
        const response = await submitProductData(formData);
        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || `HTTP error! status: ${response.status}`);
        }

        handleCreateSuccess(data, elements, event.target);

    } catch (error) {
        handleCreateError(error, elements);
    } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Create Product';
    }
}

function getCreateProductElements() {
    return {
        responseEl: document.getElementById('create-response'),
        responseTextEl: document.getElementById('create-response-text'),
        errorEl: document.getElementById('create-error'),
        successEl: document.getElementById('create-success')
    };
}

function resetCreateProductUI(elements) {
    elements.responseEl.style.display = 'none';
    elements.errorEl.style.display = 'none';
    elements.successEl.style.display = 'none';
}

function buildProductFormData() {
    const formData = new FormData();
    formData.append('name', document.getElementById('name').value);
    formData.append('description', document.getElementById('description').value);
    formData.append('price', document.getElementById('price').value);
    formData.append('stock', document.getElementById('stock').value);

    const imageFile = document.getElementById('image').files[0];
    if (imageFile) {
        formData.append('image', imageFile);
    }

    return formData;
}

async function submitProductData(formData) {
    return await fetch(`${API_BASE_URL}/products`, {
        method: 'POST',
        body: formData,
        headers: authToken ? {
            'Authorization': `Bearer ${authToken}`
        } : {}
    });
}

function handleCreateSuccess(data, elements, form) {
    elements.successEl.style.display = 'block';
    elements.successEl.textContent = '✅ Product created successfully!';

    elements.responseEl.style.display = 'block';
    elements.responseTextEl.textContent = JSON.stringify(data, null, 2);

    form.reset();

    // Redirect to products tab after 2 seconds
    setTimeout(() => {
        showTab('products');
        productsLoaded = false;
        loadProducts();
    }, 2000);
}

function handleCreateError(error, elements) {
    elements.errorEl.style.display = 'block';
    elements.errorEl.textContent = `❌ Error: ${error.message}`;
    console.error('Error:', error);
}

// ========================================
// Authentication
// ========================================
async function login(event) {
    event.preventDefault();

    const elements = getAuthElements();
    resetAuthUI(elements);

    const submitBtn = event.target.querySelector('button[type="submit"]');
    submitBtn.disabled = true;
    submitBtn.textContent = 'Logging in...';

    try {
        const credentials = getLoginCredentials();
        const response = await submitLoginData(credentials);
        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || `HTTP error! status: ${response.status}`);
        }

        handleLoginSuccess(data, elements);

    } catch (error) {
        handleLoginError(error, elements);
    } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Login';
    }
}

function getAuthElements() {
    return {
        responseEl: document.getElementById('auth-response'),
        responseTextEl: document.getElementById('auth-response-text'),
        errorEl: document.getElementById('auth-error'),
        successEl: document.getElementById('auth-success')
    };
}

function resetAuthUI(elements) {
    elements.responseEl.style.display = 'none';
    elements.errorEl.style.display = 'none';
    elements.successEl.style.display = 'none';
}

function getLoginCredentials() {
    return {
        email: document.getElementById('email').value,
        password: document.getElementById('password').value
    };
}

async function submitLoginData(credentials) {
    return await fetch(`${API_BASE_URL}/auth/login`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(credentials)
    });
}

function handleLoginSuccess(data, elements) {
    if (data.access_token || data.token) {
        authToken = data.access_token || data.token;
        localStorage.setItem('authToken', authToken);

        elements.successEl.style.display = 'block';
        elements.successEl.textContent = '✅ Login successful! Token saved.';
    }

    elements.responseEl.style.display = 'block';
    elements.responseTextEl.textContent = JSON.stringify(data, null, 2);
}

function handleLoginError(error, elements) {
    elements.errorEl.style.display = 'block';
    elements.errorEl.textContent = `❌ Error: ${error.message}`;
    console.error('Error:', error);
}

// ========================================
// Initialize App
// ========================================
window.addEventListener('DOMContentLoaded', () => {
    if (!productsLoaded) {
        productsLoaded = true;
        loadProducts();
    }
});

// ========================================
// Edit Product Modal
// ========================================
function openEditModal(product) {
    const modal = document.getElementById('editModal');

    // Fill form with product data
    document.getElementById('edit-id').value = product.id || product._id;
    document.getElementById('edit-name').value = product.name || '';
    document.getElementById('edit-description').value = product.description || '';
    document.getElementById('edit-price').value = product.price || 0;
    document.getElementById('edit-stock').value = product.stock || 0;

    // Reset file input
    document.getElementById('edit-image').value = '';

    // Reset status messages
    document.getElementById('edit-response').style.display = 'none';
    document.getElementById('edit-error').style.display = 'none';
    document.getElementById('edit-success').style.display = 'none';

    // Show modal
    modal.style.display = 'block';
}

function closeEditModal() {
    const modal = document.getElementById('editModal');
    modal.style.display = 'none';
}

// Close modal when clicking outside
window.onclick = function (event) {
    const modal = document.getElementById('editModal');
    if (event.target === modal) {
        closeEditModal();
    }
}

async function updateProduct(event) {
    event.preventDefault();

    const productId = document.getElementById('edit-id').value;
    const elements = {
        responseEl: document.getElementById('edit-response'),
        responseTextEl: document.getElementById('edit-response-text'),
        errorEl: document.getElementById('edit-error'),
        successEl: document.getElementById('edit-success')
    };

    // Reset UI
    elements.responseEl.style.display = 'none';
    elements.errorEl.style.display = 'none';
    elements.successEl.style.display = 'none';

    const submitBtn = event.target.querySelector('button[type="submit"]');
    submitBtn.disabled = true;
    submitBtn.textContent = 'Updating...';

    try {
        // ตรวจสอบว่ามี productId หรือไม่
        if (!productId) {
            throw new Error('Product ID is missing');
        }

        const imageFile = document.getElementById('edit-image').files[0];

        // ถ้ามีรูปภาพ ต้องใช้ FormData
        if (imageFile) {
            const formData = new FormData();
            formData.append('name', document.getElementById('edit-name').value);
            formData.append('description', document.getElementById('edit-description').value);
            formData.append('price', document.getElementById('edit-price').value);
            formData.append('stock', document.getElementById('edit-stock').value);
            formData.append('image', imageFile);

            console.log('========== UPDATE WITH IMAGE ==========');
            console.log('Sending as FormData (with image)');
            for (let [key, value] of formData.entries()) {
                if (value instanceof File) {
                    console.log(`  ${key}:`, `[File] ${value.name}`);
                } else {
                    console.log(`  ${key}:`, value);
                }
            }

            var response = await fetch(`${API_BASE_URL}/products/${productId}`, {
                method: 'PUT',
                body: formData,
                headers: authToken ? {
                    'Authorization': `Bearer ${authToken}`
                } : {}
            });
        } else {
            // ไม่มีรูป ส่งเป็น JSON
            const jsonData = {
                name: document.getElementById('edit-name').value,
                description: document.getElementById('edit-description').value,
                price: Number(document.getElementById('edit-price').value),
                stock: Number(document.getElementById('edit-stock').value)
            };

            console.log('========== UPDATE WITHOUT IMAGE ==========');
            console.log('Sending as JSON:', JSON.stringify(jsonData, null, 2));

            var response = await fetch(`${API_BASE_URL}/products/${productId}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    ...(authToken ? { 'Authorization': `Bearer ${authToken}` } : {})
                },
                body: JSON.stringify(jsonData)
            });
        }

        const contentType = response.headers.get('content-type');
        let data;

        if (contentType && contentType.includes('application/json')) {
            data = await response.json();
        } else {
            const text = await response.text();
            console.log('Response text:', text);
            data = { message: text };
        }

        console.log('Response:', data);

        if (!response.ok) {
            throw new Error(data.message || `HTTP error! status: ${response.status}`);
        }

        elements.successEl.style.display = 'block';
        elements.successEl.textContent = '✅ Product updated successfully!';

        elements.responseEl.style.display = 'block';
        elements.responseTextEl.textContent = JSON.stringify(data, null, 2);

        // Reload products and close modal after 1.5 seconds
        setTimeout(() => {
            closeEditModal();
            loadProducts();
        }, 1500);

    } catch (error) {
        elements.errorEl.style.display = 'block';
        elements.errorEl.innerHTML = `
            <strong>❌ Error updating product:</strong><br>
            ${error.message}<br><br>
            <strong>Troubleshooting:</strong><br>
            • Check if you're logged in (go to Authentication tab)<br>
            • Check if the API endpoint supports PUT or PATCH method<br>
            • Check browser console for more details
        `;
        console.error('❌ Error:', error);
        console.error('Product ID:', productId);
        console.error('API Base URL:', API_BASE_URL);
    } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Update Product';
    }
}

// ========================================
// Delete Product
// ========================================
async function deleteProduct(productId) {
    if (!confirm('Are you sure you want to delete this product?')) {
        return;
    }

    try {
        const response = await fetch(`${API_BASE_URL}/products/${productId}`, {
            method: 'DELETE',
            headers: {
                'Content-Type': 'application/json',
                ...(authToken ? { 'Authorization': `Bearer ${authToken}` } : {})
            }
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || `HTTP error! status: ${response.status}`);
        }

        alert('✅ Product deleted successfully!');
        loadProducts();

    } catch (error) {
        alert(`❌ Error deleting product: ${error.message}`);
        console.error('Error:', error);
    }
}
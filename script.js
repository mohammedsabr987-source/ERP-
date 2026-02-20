// ==================== إدارة البيانات ====================
let userData = JSON.parse(localStorage.getItem('erp_user')) || null;
let products = JSON.parse(localStorage.getItem('erp_products')) || [];
let deletedProducts = JSON.parse(localStorage.getItem('erp_deleted')) || [];
let invoices = JSON.parse(localStorage.getItem('erp_invoices')) || [];
let purchases = JSON.parse(localStorage.getItem('erp_purchases')) || [];
let salesReturns = JSON.parse(localStorage.getItem('erp_sales_returns')) || [];
let purchaseReturns = JSON.parse(localStorage.getItem('erp_purchase_returns')) || [];
let employees = JSON.parse(localStorage.getItem('erp_employees')) || [];
let attendanceDB = JSON.parse(localStorage.getItem('erp_attendance')) || {};
let editingInvoiceIndex = -1;
let editingPurchaseIndex = -1;
let currentSection = 'dashboard';

// ==================== تسجيل الدخول ====================
function renderLoginUI() {
    const container = document.getElementById('loginContainer');
    const loginPage = document.getElementById('loginPage');
    const mainApp = document.getElementById('mainApp');

    loginPage.style.display = 'flex';
    mainApp.classList.remove('visible');
    setTimeout(() => { mainApp.style.display = 'none'; }, 500); 

    const isRegistered = userData && userData.username && userData.password;

    if (isRegistered) {
        container.innerHTML = `
            <h2>تسجيل الدخول</h2>
            <div class="profile-preview">
                <img src="${userData.image || ''}" onerror="this.src='data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%2250%22 height=%2250%22 viewBox=%220 0 24 24%22 fill=%22%2394a3b8%22><path d=%22M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z%22/></svg>'" />
            </div>
            <input type="text" id="loginUser" class="login-input" value="${userData.username}" readonly />
            <input type="password" id="loginPass" class="login-input" placeholder="أدخل كلمة المرور" />
            <button id="btnLogin" class="login-btn">دخول</button>
            <p id="loginMsg" class="login-msg"></p>
        `;
        document.getElementById('btnLogin').onclick = () => {
            const pass = document.getElementById('loginPass').value;
            const msg = document.getElementById('loginMsg');
            if (!pass) {
                msg.textContent = "الرجاء إدخال كلمة المرور";
                msg.style.display = 'block';
                return;
            }
            if (pass === userData.password) {
                enterApp();
            } else {
                msg.textContent = "كلمة المرور غير صحيحة!";
                msg.style.display = 'block';
            }
        };
    } else {
        container.innerHTML = `
            <h2>مرحباً بـك في نــظام ( ERP ) <br> إنشاء حساب جديد</h2>
            <div class="profile-preview" id="regPreview">
                <i class="fas fa-user"></i>
            </div>
            <input type="text" id="regUser" class="login-input" placeholder="اسم المستخدم" />
            <input type="password" id="regPass" class="login-input" placeholder="إنشاء كلمة مرور جديدة" />
            <input type="password" id="regConfirmPass" class="login-input" placeholder="تأكيد كلمة المرور" />
            <input type="file" id="regImage" class="login-input" accept="image/*" />
            <button id="btnRegister" class="login-btn">تسجيل ودخول</button>
            <p id="regMsg" class="login-msg"></p>
        `;
        document.getElementById('regImage').addEventListener('change', function(e) {
            const file = e.target.files[0];
            const preview = document.getElementById('regPreview');
            if (file) {
                const reader = new FileReader();
                reader.onload = function(evt) {
                    preview.innerHTML = `<img src="${evt.target.result}" />`;
                };
                reader.readAsDataURL(file);
            } else {
                preview.innerHTML = '<i class="fas fa-user"></i>';
            }
        });
        document.getElementById('btnRegister').onclick = () => {
            const user = document.getElementById('regUser').value.trim();
            const pass = document.getElementById('regPass').value;
            const confirmPass = document.getElementById('regConfirmPass').value;
            const imgInput = document.getElementById('regImage');
            const msg = document.getElementById('regMsg');
            if (!user) { msg.textContent = "أدخل اسم المستخدم"; msg.style.display = 'block'; return; }
            if (!pass) { msg.textContent = "أدخل كلمة المرور"; msg.style.display = 'block'; return; }
            if (pass !== confirmPass) { msg.textContent = "كلمة المرور غير متطابقة"; msg.style.display = 'block'; return; }
            if (imgInput.files && imgInput.files[0]) {
                const reader = new FileReader();
                reader.onload = function(evt) {
                    userData = {
                        username: user,
                        password: pass,
                        image: evt.target.result
                    };
                    localStorage.setItem('erp_user', JSON.stringify(userData));
                    enterApp();
                };
                reader.readAsDataURL(imgInput.files[0]);
            } else {
                userData = {
                    username: user,
                    password: pass,
                    image: ''
                };
                localStorage.setItem('erp_user', JSON.stringify(userData));
                enterApp();
            }
        };
    }
}

function enterApp() {
    const loginPage = document.getElementById('loginPage');
    const mainApp = document.getElementById('mainApp');
    loginPage.style.display = 'none';
    mainApp.style.display = 'flex';
    void mainApp.offsetWidth; 
    mainApp.classList.add('visible');
    initApp();
}

function initApp() {
    document.getElementById('menuUsername').textContent = formatName(userData.username);
    document.getElementById('settingsUsername').textContent = formatName(userData.username);
    if (userData.image) {
        document.getElementById('menuProfileImg').src = userData.image;
        document.getElementById('settingsProfileImg').src = userData.image;
    }
    renderAll();
    loadReturnProducts();
    renderEmployees();
    renderInventory();
    const now = new Date();
    document.getElementById('attYear').value = now.getFullYear();
    document.getElementById('attMonth').value = now.getMonth();
}

function formatName(name) {
    if(!name) return '';
    return name.split(' ').map(word =>
        word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()
    ).join(' ');
}

// ==================== التنقل ====================
document.querySelectorAll('.menu a[data-section]').forEach(link => {
    link.addEventListener('click', function(e) {
        e.preventDefault();
        document.querySelectorAll('.menu a').forEach(a => a.classList.remove('active'));
        this.classList.add('active');
        const sectionId = this.getAttribute('data-section');
        document.querySelectorAll('.section').forEach(sec => sec.classList.remove('active'));
        const targetSection = document.getElementById(sectionId);
        if (targetSection) {
            targetSection.classList.add('active');
            currentSection = sectionId;
            if (sectionId === 'deleted') renderDeleted();
            else if (sectionId === 'employees') renderEmployees();
            else if (sectionId === 'inventory') renderInventory();
            else if (sectionId === 'sales') renderSales();
            else if (sectionId === 'salesReturns') renderSalesReturns();
            else if (sectionId === 'purchases') renderPurchases();
            else if (sectionId === 'purchaseReturns') renderPurchaseReturns();
            else if (sectionId === 'attendance') loadAttendanceGrid();
        }
    });
});

document.getElementById('logoutBtn').addEventListener('click', function(e) {
    e.preventDefault();
    renderLoginUI();
});

// ==================== الحضور والغياب ====================
function getDaysInMonth(year, month) {
    return new Date(year, month + 1, 0).getDate();
}

document.getElementById('loadAttendanceBtn').addEventListener('click', loadAttendanceGrid);

function loadAttendanceGrid() {
    const year = parseInt(document.getElementById('attYear').value);
    const month = parseInt(document.getElementById('attMonth').value);
    const daysCount = getDaysInMonth(year, month);
    const thead = document.getElementById('attHead');
    const tbody = document.getElementById('attBody');
    let headHTML = '<tr><th>#</th><th>الموظف</th>';
    for(let i=1; i<=daysCount; i++) headHTML += `<th>${i}</th>`;
    headHTML += '<th>خصم الشهر</th><th>تسليم الراتب</th></tr>';
    thead.innerHTML = headHTML;
    tbody.innerHTML = '';
    employees.forEach((emp, index) => {
        const displayIndex = index + 1;
        const recordKey = `${emp.id}_${year}_${month}`;
        const record = attendanceDB[recordKey] || { days: [], deduction: 0, paid: false, finalSalary: 0 };
        let tr = document.createElement('tr');
        tr.innerHTML = `<td>${displayIndex}</td><td>${emp.name}</td>`;
        for(let i=1; i<=daysCount; i++) {
            const dayStatus = record.days[i] || null;
            let className = 'day-cell';
            if(dayStatus === 'present') className += ' present';
            else if(dayStatus === 'absent') className += ' absent';
            tr.innerHTML += `<td class="${className}" onclick="toggleAttendance(${emp.id}, ${year}, ${month}, ${i})">${i}</td>`;
        }
        const isPaid = record.paid;
        const deductionVal = record.deduction || 0;
        tr.innerHTML += `
            <td>
                <input type="number" class="month-deduction-input"
                    id="ded_${emp.id}"
                    value="${deductionVal}"
                    ${isPaid ? 'disabled' : ''}
                    onchange="saveDeductionTemp(${emp.id}, this.value)">
            </td>
            <td class="month-action-cell">
                <button class="pay-btn" onclick="deliverSalary(${emp.id}, ${year}, ${month})" ${isPaid ? 'disabled' : ''}>
                    ${isPaid ? 'تم التسليم' : '<i class="fas fa-hand-holding-usd"></i> تسليم الراتب'}
                </button>
            </td>
        `;
        tbody.appendChild(tr);
    });
}

function toggleAttendance(empId, year, month, day) {
    const key = `${empId}_${year}_${month}`;
    if(!attendanceDB[key]) attendanceDB[key] = { days: [], deduction: 0, paid: false, finalSalary: 0 };
    const current = attendanceDB[key].days[day] || null;
    let next = 'present';
    if(current === 'present') next = 'absent';
    else if(current === 'absent') next = null;
    attendanceDB[key].days[day] = next;
    localStorage.setItem('erp_attendance', JSON.stringify(attendanceDB));
    loadAttendanceGrid();
}

function saveDeductionTemp(empId, val) {
    // UI placeholder
}

function deliverSalary(empId, year, month) {
    const emp = employees.find(e => e.id === empId);
    if(!emp) return;
    const key = `${empId}_${year}_${month}`;
    const deductionInput = document.getElementById(`ded_${empId}`);
    const deduction = parseFloat(deductionInput.value) || 0;
    const totalAddons = (emp.incentives || 0) + (emp.allowances || 0) + (emp.bonuses || 0);
    const netSalary = emp.salary + totalAddons - deduction;
    if(!attendanceDB[key]) attendanceDB[key] = { days: [], deduction: 0, paid: false };
    attendanceDB[key].deduction = deduction;
    attendanceDB[key].paid = true;
    attendanceDB[key].finalSalary = netSalary;
    localStorage.setItem('erp_attendance', JSON.stringify(attendanceDB));
    renderDashboardStats();
    renderEmployees();
    loadAttendanceGrid();
    alert(`تم تسليم راتب الموظف ${emp.name} بنجاح!\nالصافي: ${netSalary.toFixed(2)} جنيه`);
}

// ==================== المشتريات والمبيعات ====================
function loadReturnProducts() {
    const saleSelect = document.getElementById('returnSaleProductSelect');
    saleSelect.innerHTML = '<option value="">اختر منتجًا من فواتير المبيعات</option>';
    const soldItemsMap = new Map();
    invoices.forEach(inv => {
        const key = `${inv.productId}-${inv.salePrice}`;
        if (soldItemsMap.has(key)) {
            soldItemsMap.get(key).quantity += inv.quantity;
        } else {
            soldItemsMap.set(key, {
                id: inv.productId,
                title: inv.productName,
                salePrice: inv.salePrice,
                quantity: inv.quantity,
                productCode: inv.productCode,
                unit: inv.unit
            });
        }
    });
    soldItemsMap.forEach(item => {
        const option = document.createElement('option');
        option.value = item.id;
        option.setAttribute('data-sale-price', item.salePrice);
        option.setAttribute('data-available', item.quantity);
        option.setAttribute('data-product-code', item.productCode || '');
        option.setAttribute('data-unit', item.unit || '');
        option.textContent = `${item.title} [${item.productCode || '—'}] (وحدة: ${item.unit || '—'} - سعر البيع: ${item.salePrice.toFixed(2)}) - تم بيعه: ${item.quantity} وحدة`;
        saleSelect.appendChild(option);
    });
    const purchaseSelect = document.getElementById('returnPurchaseProductSelect');
    purchaseSelect.innerHTML = '<option value="">اختر منتجًا من المشتريات</option>';
    products.forEach(product => {
        if (product.count > 0) {
            const option = document.createElement('option');
            option.value = product.id;
            option.setAttribute('data-product-code', product.productCode || '');
            option.setAttribute('data-unit', product.unit || '');
            option.textContent = `${product.title} [${product.productCode || '—'}] (وحدة: ${product.unit || '—'} - سعر: ${product.purchasePrice.toFixed(2)}) - الكمية: ${product.count}`;
            purchaseSelect.appendChild(option);
        }
    });
}

document.getElementById('returnSaleProductSelect').addEventListener('change', function() {
    const selectedOption = this.options[this.selectedIndex];
    const salePrice = parseFloat(selectedOption.getAttribute('data-sale-price'));
    const availableQty = parseFloat(selectedOption.getAttribute('data-available')) || 0;
    if (salePrice) {
        document.getElementById('returnSalePrice').value = salePrice;
        document.getElementById('returnSaleQuantity').value = 1;
        document.getElementById('returnSaleQuantity').max = availableQty;
    } else {
        document.getElementById('returnSalePrice').value = '';
    }
});

document.getElementById('returnPurchaseProductSelect').addEventListener('change', function() {
    const productId = parseInt(this.value);
    const product = products.find(p => p.id === productId);
    if (product) {
        document.getElementById('returnPurchasePrice').value = product.purchasePrice;
        document.getElementById('returnPurchaseQuantity').value = 1;
        document.getElementById('returnPurchaseQuantity').max = product.count;
    } else {
        document.getElementById('returnPurchasePrice').value = '';
    }
});

function saveSalesReturn() {
    const productId = parseInt(document.getElementById('returnSaleProductSelect').value);
    const returnPrice = parseFloat(document.getElementById('returnSalePrice').value);
    const quantity = parseFloat(document.getElementById('returnSaleQuantity').value) || 0;
    if (!productId || isNaN(returnPrice) || returnPrice <= 0 || quantity <= 0) {
        alert('الرجاء اختيار منتج وملء الحقول المطلوبة');
        return;
    }
    const product = products.find(p => p.id === productId);
    if (!product) { alert('المنتج غير موجود في المخزون.'); return; }
    const totalSold = invoices.filter(inv => inv.productId === productId && inv.salePrice === returnPrice).reduce((sum, inv) => sum + inv.quantity, 0);
    const totalReturned = salesReturns.filter(ret => ret.productId === productId && ret.returnPrice === returnPrice).reduce((sum, ret) => sum + ret.quantity, 0);
    if (quantity > totalSold - totalReturned) { alert('الكمية المرتجعة أكبر من الكمية المباعة المتبقية.'); return; }
    product.count += quantity;
    salesReturns.push({
        id: Date.now(),
        productId: product.id,
        productName: product.title,
        productCode: product.productCode,
        unit: product.unit || '',
        returnPrice,
        quantity,
        date: new Date().toLocaleDateString('ar-EG')
    });
    saveData();
    renderAll();
    renderInventory();
    clearSalesReturnForm();
    alert(`تمت إضافة ${quantity} وحدة إلى المخزون.`);
}

function clearSalesReturnForm() {
    document.getElementById('returnSaleProductSelect').value = '';
    document.getElementById('returnSalePrice').value = '';
    document.getElementById('returnSaleQuantity').value = '1';
}

function savePurchaseReturn() {
    const productId = parseInt(document.getElementById('returnPurchaseProductSelect').value);
    const returnPrice = parseFloat(document.getElementById('returnPurchasePrice').value);
    const quantity = parseFloat(document.getElementById('returnPurchaseQuantity').value) || 0;
    if (!productId || isNaN(returnPrice) || returnPrice <= 0 || quantity <= 0) {
        alert('الرجاء اختيار منتج وملء الحقول المطلوبة');
        return;
    }
    const product = products.find(p => p.id === productId);
    if (!product) { alert('المنتج غير موجود.'); return; }
    if (quantity > product.count) { alert(`الكمية المرتجعة أكبر من الكمية المتاحة (${product.count}).`); return; }
    product.count -= quantity;
    purchaseReturns.push({
        id: Date.now(),
        productId: product.id,
        productName: product.title,
        productCode: product.productCode,
        unit: product.unit || '',
        returnPrice,
        quantity,
        date: new Date().toLocaleDateString('ar-EG')
    });
    saveData();
    renderAll();
    renderInventory();
    clearPurchaseReturnForm();
    alert(`تمت إزالة ${quantity} وحدة من المخزون.`);
}

function clearPurchaseReturnForm() {
    document.getElementById('returnPurchaseProductSelect').value = '';
    document.getElementById('returnPurchasePrice').value = '';
    document.getElementById('returnPurchaseQuantity').value = '1';
}

document.getElementById('searchProductBtn').addEventListener('click', function() {
    const input = document.getElementById('invoiceProductNameInput').value.trim();
    if (!input) { alert('الرجاء إدخال اسم المنتج أو الكود للبحث.'); return; }
    const term = input.toLowerCase();
    let product = products.find(p => p.productCode && p.productCode.toLowerCase() === term && p.count > 0);
    if (!product) product = products.find(p => p.title.toLowerCase().includes(term) && p.count > 0);
    if (product) {
        document.getElementById('invoiceSalePrice').value = product.salePrice;
        document.getElementById('invoiceProductNameInput').value = product.title;
        document.getElementById('invoiceProductCodeDisplay').value = product.productCode || '';
        document.getElementById('invoiceQuantity').max = product.count;
        document.getElementById('invoiceQuantity').value = 1;
    } else {
        alert('المنتج غير موجود أو الكمية منه صفر.');
        document.getElementById('invoiceSalePrice').value = '';
        document.getElementById('invoiceProductCodeDisplay').value = '';
        document.getElementById('invoiceQuantity').value = '1';
    }
});

function saveInvoice() {
    const customerName = document.getElementById('invoiceCustomerName').value.trim();
    const customerPhone = document.getElementById('invoiceCustomerPhone').value.trim();
    const productName = document.getElementById('invoiceProductNameInput').value.trim();
    const productCode = document.getElementById('invoiceProductCodeDisplay').value.trim();
    const salePrice = parseFloat(document.getElementById('invoiceSalePrice').value);
    const quantity = parseFloat(document.getElementById('invoiceQuantity').value) || 0;
    const invoiceName = document.getElementById('invoiceName').value.trim() || 'فاتورة جديدة';
    if (!customerName || !customerPhone || !productName || isNaN(salePrice) || salePrice <= 0) {
        alert('الرجاء ملء جميع الحقول المطلوبة');
        return;
    }
    const product = products.find(p => p.title === productName && (!productCode || p.productCode === productCode));
    if (!product || product.count < quantity) { alert('المنتج غير متوفر أو الكمية غير كافية.'); return; }
    const total = salePrice * quantity;
    product.count -= quantity;
    if (editingInvoiceIndex >= 0) {
        const oldInvoice = invoices[editingInvoiceIndex];
        const oldProduct = products.find(p => p.id === oldInvoice.productId);
        if (oldProduct) oldProduct.count += oldInvoice.quantity;
        invoices[editingInvoiceIndex] = {
            id: oldInvoice.id,
            invoiceName,
            customerName,
            customerPhone,
            productId: product.id,
            productName: product.title,
            productCode: product.productCode,
            unit: product.unit || '',
            salePrice,
            quantity,
            total: parseFloat(total.toFixed(2)),
            date: oldInvoice.date
        };
        editingInvoiceIndex = -1;
        document.getElementById('saveInvoiceBtn').textContent = 'حفظ فاتورة المبيعات';
    } else {
        invoices.push({
            id: Date.now(),
            invoiceName,
            customerName,
            customerPhone,
            productId: product.id,
            productName: product.title,
            productCode: product.productCode,
            unit: product.unit || '',
            salePrice,
            quantity,
            total: parseFloat(total.toFixed(2)),
            date: new Date().toLocaleDateString('ar-EG')
        });
    }
    saveData();
    renderAll();
    renderInventory();
    document.getElementById('invoiceCustomerName').value = '';
    document.getElementById('invoiceCustomerPhone').value = '';
    document.getElementById('invoiceProductNameInput').value = '';
    document.getElementById('invoiceProductCodeDisplay').value = '';
    document.getElementById('invoiceSalePrice').value = '';
    document.getElementById('invoiceQuantity').value = '1';
    document.getElementById('invoiceName').value = '';
}

function editInvoice(index) {
    const inv = invoices[index];
    document.getElementById('invoiceCustomerName').value = inv.customerName;
    document.getElementById('invoiceCustomerPhone').value = inv.customerPhone;
    document.getElementById('invoiceProductNameInput').value = inv.productName;
    document.getElementById('invoiceProductCodeDisplay').value = inv.productCode || '';
    document.getElementById('invoiceSalePrice').value = inv.salePrice;
    document.getElementById('invoiceQuantity').value = inv.quantity;
    document.getElementById('invoiceName').value = inv.invoiceName;
    editingInvoiceIndex = index;
    document.getElementById('saveInvoiceBtn').textContent = 'تحديث الفاتورة';
    document.getElementById('sales').scrollIntoView({ behavior: 'smooth' });
}

function deleteInvoice(index) {
    if (confirm('هل تريد حذف هذه الفاتورة؟ سيتم إعادة الكمية إلى المخزون.')) {
        const inv = invoices[index];
        const product = products.find(p => p.id === inv.productId);
        if (product) product.count += inv.quantity;
        invoices.splice(index, 1);
        saveData();
        renderAll();
    }
}

function createPurchase() {
    const title = document.getElementById('purchaseTitle').value.trim();
    const productCode = document.getElementById('purchaseProductCode').value.trim();
    const purchasePrice = parseFloat(document.getElementById('purchasePriceInput').value);
    const salePrice = parseFloat(document.getElementById('purchaseSalePriceInput').value);
    const count = parseFloat(document.getElementById('purchaseCount').value) || 0;
    const unit = document.getElementById('purchaseUnitInput').value.trim();
    const category = document.getElementById('purchaseCategoryInput').value.trim();
    if (!title || isNaN(purchasePrice) || purchasePrice <= 0 || isNaN(salePrice) || salePrice <= 0 || !category || count <= 0) {
        alert('الرجاء ملء جميع الحقول المطلوبة بشكل صحيح (تأكد من كتابة فئة)');
        return;
    }
    let existingProduct = null;
    if (productCode) existingProduct = products.find(p => p.productCode === productCode);
    if (!existingProduct) existingProduct = products.find(p => p.title === title && p.category === category && p.purchasePrice === purchasePrice && p.salePrice === salePrice);
    const total = purchasePrice * count;
    let newProductId;
    if (editingPurchaseIndex >= 0) {
        const oldPurchase = purchases[editingPurchaseIndex];
        const oldProduct = products.find(p => p.id === oldPurchase.productId);
        if (oldProduct) oldProduct.count -= oldPurchase.count;
        if (existingProduct) {
            existingProduct.count += count;
            existingProduct.purchasePrice = purchasePrice;
            existingProduct.salePrice = salePrice;
            if(unit) existingProduct.unit = unit;
            newProductId = existingProduct.id;
        } else {
            newProductId = Date.now();
            products.push({
                id: newProductId, title, productCode, salePrice, purchasePrice, discount: 0, taxes: 0,
                unit: unit || 'قطعة', count, category, total: 0, favorited: false, createdAt: new Date().toLocaleDateString('ar-EG')
            });
        }
        purchases[editingPurchaseIndex] = {
            id: Date.now(), productId: newProductId, title, productCode, category, unit: unit || 'قطعة',
            purchasePrice, salePrice, count, total: parseFloat(total.toFixed(2)), date: oldPurchase.date
        };
        editingPurchaseIndex = -1;
        document.getElementById('createPurchaseBtn').textContent = 'حفظ فاتورة المشتريات';
    } else {
        if (existingProduct) {
            existingProduct.count += count;
            existingProduct.purchasePrice = purchasePrice;
            existingProduct.salePrice = salePrice;
            if(unit) existingProduct.unit = unit;
            newProductId = existingProduct.id;
        } else {
            newProductId = Date.now();
            products.push({
                id: newProductId, title, productCode, salePrice, purchasePrice, discount: 0, taxes: 0,
                unit: unit || 'قطعة', count, category, total: 0, favorited: false, createdAt: new Date().toLocaleDateString('ar-EG')
            });
        }
        purchases.push({
            id: Date.now(), productId: newProductId, title, productCode, category, unit: unit || 'قطعة',
            purchasePrice, salePrice, count, total: parseFloat(total.toFixed(2)), date: new Date().toLocaleDateString('ar-EG')
        });
    }
    saveData();
    renderAll();
    renderInventory();
    clearPurchaseForm();
}

function clearPurchaseForm() {
    document.getElementById('purchaseTitle').value = '';
    document.getElementById('purchaseProductCode').value = '';
    document.getElementById('purchasePriceInput').value = '';
    document.getElementById('purchaseSalePriceInput').value = '';
    document.getElementById('purchaseCount').value = '';
    document.getElementById('purchaseUnitInput').value = '';
    document.getElementById('purchaseCategoryInput').value = '';
}

function editPurchase(index) {
    const pur = purchases[index];
    document.getElementById('purchaseTitle').value = pur.title;
    document.getElementById('purchaseProductCode').value = pur.productCode || '';
    document.getElementById('purchasePriceInput').value = pur.purchasePrice;
    document.getElementById('purchaseSalePriceInput').value = pur.salePrice;
    document.getElementById('purchaseCount').value = pur.count;
    document.getElementById('purchaseUnitInput').value = pur.unit || '';
    document.getElementById('purchaseCategoryInput').value = pur.category;
    editingPurchaseIndex = index;
    document.getElementById('createPurchaseBtn').textContent = 'تحديث فاتورة المشتريات';
    document.getElementById('purchases').scrollIntoView({ behavior: 'smooth' });
}

function deletePurchase(index) {
    if (confirm('هل تريد حذف فاتورة المشتريات؟ سيتم خصم الكمية من المخزون.')) {
        const pur = purchases[index];
        const product = products.find(p => p.id === pur.productId);
        if (product) {
            product.count -= pur.count;
            if (product.count <= 0) {
                const prodIndex = products.findIndex(p => p.id === pur.productId);
                if (prodIndex >= 0) products.splice(prodIndex, 1);
            }
        }
        purchases.splice(index, 1);
        saveData();
        renderAll();
        renderInventory();
        loadReturnProducts();
    }
}

// ==================== الموظفين ====================
function saveEmployee() {
    const name = document.getElementById('empName').value.trim();
    const nationalId = document.getElementById('empNationalId').value.trim();
    const phone = document.getElementById('empPhone').value.trim();
    const job = document.getElementById('empJob').value.trim();
    const salary = parseFloat(document.getElementById('empSalary').value) || 0;
    const incentives = parseFloat(document.getElementById('empIncentives').value) || 0;
    const allowances = parseFloat(document.getElementById('empAllowances').value) || 0;
    const bonuses = parseFloat(document.getElementById('empBonuses').value) || 0;
    if (!name || !nationalId || !phone || !job) {
        alert('الرجاء ملء الحقول الأساسية: الاسم، الرقم القومي، الهاتف، المهنة');
        return;
    }
    const netSalary = salary + incentives + allowances + bonuses;
    employees.push({
        id: Date.now(),
        name, nationalId, phone, job, salary, incentives, allowances, bonuses, netSalary,
        createdAt: new Date().toLocaleDateString('ar-EG')
    });
    saveData();
    renderEmployees();
    renderDashboardStats();
    clearEmployeeForm();
}

function clearEmployeeForm() {
    document.getElementById('empName').value = '';
    document.getElementById('empNationalId').value = '';
    document.getElementById('empPhone').value = '';
    document.getElementById('empJob').value = '';
    document.getElementById('empSalary').value = '';
    document.getElementById('empIncentives').value = '0';
    document.getElementById('empAllowances').value = '0';
    document.getElementById('empBonuses').value = '0';
}

function editEmployee(id) {
    const emp = employees.find(e => e.id === id);
    if (!emp) return;
    document.getElementById('empName').value = emp.name;
    document.getElementById('empNationalId').value = emp.nationalId;
    document.getElementById('empPhone').value = emp.phone;
    document.getElementById('empJob').value = emp.job;
    document.getElementById('empSalary').value = emp.salary;
    document.getElementById('empIncentives').value = emp.incentives;
    document.getElementById('empAllowances').value = emp.allowances;
    document.getElementById('empBonuses').value = emp.bonuses;
    const saveBtn = document.getElementById('saveEmployeeBtn');
    saveBtn.textContent = 'تحديث الموظف';
    saveBtn.onclick = () => updateEmployee(id);
    document.getElementById('employees').scrollIntoView({ behavior: 'smooth' });
}

function updateEmployee(id) {
    const name = document.getElementById('empName').value.trim();
    const nationalId = document.getElementById('empNationalId').value.trim();
    const phone = document.getElementById('empPhone').value.trim();
    const job = document.getElementById('empJob').value.trim();
    const salary = parseFloat(document.getElementById('empSalary').value) || 0;
    const incentives = parseFloat(document.getElementById('empIncentives').value) || 0;
    const allowances = parseFloat(document.getElementById('empAllowances').value) || 0;
    const bonuses = parseFloat(document.getElementById('empBonuses').value) || 0;
    if (!name || !nationalId || !phone || !job) {
        alert('الرجاء ملء الحقول الأساسية: الاسم، الرقم القومي، الهاتف، المهنة');
        return;
    }
    const netSalary = salary + incentives + allowances + bonuses;
    const index = employees.findIndex(e => e.id === id);
    if (index === -1) return;
    employees[index] = {
        id, name, nationalId, phone, job, salary, incentives, allowances, bonuses, netSalary,
        createdAt: employees[index].createdAt
    };
    saveData();
    renderEmployees();
    resetEmployeeForm();
}

function deleteEmployee(id) {
    if (confirm('هل تريد حذف هذا الموظف؟')) {
        employees = employees.filter(e => e.id !== id);
        saveData();
        renderEmployees();
        renderDashboardStats();
    }
}

function resetEmployeeForm() {
    clearEmployeeForm();
    const saveBtn = document.getElementById('saveEmployeeBtn');
    saveBtn.textContent = 'حفظ الموظف';
    saveBtn.onclick = saveEmployee;
}

function renderEmployees() {
    const tbody = document.getElementById('employeesList');
    tbody.innerHTML = '';
    employees.forEach((emp, index) => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${index + 1}</td>
            <td>${emp.name}</td>
            <td>${emp.nationalId}</td>
            <td>${emp.phone}</td>
            <td>${emp.job}</td>
            <td><span class="price">${emp.netSalary.toFixed(2)}</span></td>
            <td class="actions-cell">
                <button class="action-btn btn-edit" onclick="editEmployee(${emp.id})"><i class="fas fa-edit"></i></button>
                <button class="action-btn btn-delete" onclick="deleteEmployee(${emp.id})"><i class="fas fa-trash"></i></button>
            </td>
        `;
        tbody.appendChild(row);
    });
}

// ==================== المحذوفات والعرض ====================
function renderDeleted() {
    const tbody = document.getElementById('deletedList');
    tbody.innerHTML = '';
    deletedProducts.forEach((product, index) => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${index + 1}</td>
            <td>${product.title}</td>
            <td><span class="price">${product.salePrice.toFixed(2)}</span></td>
            <td><span class="count">${product.count}</span></td>
            <td class="actions-cell">
                <button class="action-btn btn-restore" onclick="restoreProduct(${index})"><i class="fas fa-undo"></i></button>
                <button class="action-btn btn-perm-delete" onclick="permanentDelete(${index})"><i class="fas fa-times"></i></button>
            </td>
        `;
        tbody.appendChild(row);
    });
}

function restoreProduct(index) {
    if (index >= 0 && index < deletedProducts.length) {
        products.push(deletedProducts[index]);
        deletedProducts.splice(index, 1);
        saveData();
        renderAll();
        renderInventory();
        loadReturnProducts();
    }
}

function permanentDelete(index) {
    if (confirm('هل أنت متأكد من الحذف النهائي؟')) {
        deletedProducts.splice(index, 1);
        saveData();
        renderDeleted();
    }
}

function renderDashboardStats() {
    const totalSales = invoices.reduce((sum, inv) => sum + inv.total, 0);
    const totalSalesReturns = salesReturns.reduce((sum, ret) => sum + (ret.returnPrice * ret.quantity), 0);
    const netSales = totalSales - totalSalesReturns;
    const totalPurchases = purchases.reduce((sum, pur) => sum + pur.total, 0);
    const totalPurchaseReturns = purchaseReturns.reduce((sum, ret) => sum + (ret.returnPrice * ret.quantity), 0);
    const netPurchases = totalPurchases - totalPurchaseReturns;
    let totalPaidSalaries = 0;
    Object.values(attendanceDB).forEach(record => { if(record.paid) totalPaidSalaries += record.finalSalary; });
    const totalProfit = netSales - netPurchases;
    const netProfit = totalProfit - totalPaidSalaries;
    document.getElementById('totalSales').textContent = netSales.toFixed(2);
    document.getElementById('totalPurchases').textContent = netPurchases.toFixed(2);
    document.getElementById('totalSalaries').textContent = totalPaidSalaries.toFixed(2);
    document.getElementById('totalProfit').textContent = totalProfit.toFixed(2);
    document.getElementById('netProfit').textContent = netProfit.toFixed(2);
}

function renderSales() {
    const tbody = document.getElementById('salesList');
    tbody.innerHTML = '';
    invoices.forEach((inv, index) => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${index + 1}</td>
            <td>${inv.invoiceName}</td>
            <td>${inv.customerName}</td>
            <td>${inv.customerPhone}</td>
            <td>${inv.productName}</td>
            <td>${inv.productCode || '—'}</td>
            <td>${inv.unit || '—'}</td>
            <td>${inv.quantity}</td>
            <td><span class="price">${inv.total.toFixed(2)}</span></td>
            <td class="actions-cell">
                <button class="action-btn btn-edit" onclick="editInvoice(${index})"><i class="fas fa-edit"></i></button>
                <button class="action-btn btn-delete" onclick="deleteInvoice(${index})"><i class="fas fa-trash"></i></button>
            </td>
        `;
        tbody.appendChild(row);
    });
}

function renderPurchases() {
    const tbody = document.getElementById('purchasesList');
    tbody.innerHTML = '';
    purchases.forEach((purchase, index) => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${index + 1}</td>
            <td>${purchase.title}</td>
            <td>${purchase.productCode || '—'}</td>
            <td>${purchase.unit || '—'}</td>
            <td>${purchase.category}</td>
            <td>${purchase.purchasePrice.toFixed(2)}</td>
            <td>${purchase.salePrice.toFixed(2)}</td>
            <td>${purchase.count}</td>
            <td><span class="price">${purchase.total.toFixed(2)}</span></td>
            <td class="actions-cell">
                <button class="action-btn btn-edit" onclick="editPurchase(${index})"><i class="fas fa-edit"></i></button>
                <button class="action-btn btn-delete" onclick="deletePurchase(${index})"><i class="fas fa-trash"></i></button>
            </td>
        `;
        tbody.appendChild(row);
    });
}

function renderSalesReturns() {
    const tbody = document.getElementById('salesReturnsList');
    tbody.innerHTML = '';
    salesReturns.forEach((ret, index) => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${index + 1}</td>
            <td>${ret.productName}</td>
            <td>${ret.productCode || '—'}</td>
            <td>${ret.unit || '—'}</td>
            <td>${ret.returnPrice.toFixed(2)}</td>
            <td>${ret.quantity}</td>
            <td>${ret.date}</td>
        `;
        tbody.appendChild(row);
    });
}

function renderPurchaseReturns() {
    const tbody = document.getElementById('purchaseReturnsList');
    tbody.innerHTML = '';
    purchaseReturns.forEach((ret, index) => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${index + 1}</td>
            <td>${ret.productName}</td>
            <td>${ret.productCode || '—'}</td>
            <td>${ret.unit || '—'}</td>
            <td>${ret.returnPrice.toFixed(2)}</td>
            <td>${ret.quantity}</td>
            <td>${ret.date}</td>
        `;
        tbody.appendChild(row);
    });
}

function renderInventory() {
    const tbody = document.getElementById('inventoryList');
    tbody.innerHTML = '';
    products.forEach(product => {
        const purchaseValue = product.purchasePrice * product.count;
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${product.productCode || product.id}</td>
            <td>${product.title}</td>
            <td>${product.unit || 'قطعة'}</td>
            <td>${product.purchasePrice.toFixed(2)}</td>
            <td>${product.salePrice.toFixed(2)}</td>
            <td>${product.count}</td>
            <td>${purchaseValue.toFixed(2)}</td>
        `;
        tbody.appendChild(row);
    });
}

function renderAll() {
    renderDashboardStats();
    renderSales();
    renderSalesReturns();
    renderPurchases();
    renderPurchaseReturns();
    renderInventory();
    renderEmployees();
    loadReturnProducts();
}

function saveData() {
    localStorage.setItem('erp_products', JSON.stringify(products));
    localStorage.setItem('erp_deleted', JSON.stringify(deletedProducts));
    localStorage.setItem('erp_invoices', JSON.stringify(invoices));
    localStorage.setItem('erp_purchases', JSON.stringify(purchases));
    localStorage.setItem('erp_sales_returns', JSON.stringify(salesReturns));
    localStorage.setItem('erp_purchase_returns', JSON.stringify(purchaseReturns));
    localStorage.setItem('erp_employees', JSON.stringify(employees));
    localStorage.setItem('erp_attendance', JSON.stringify(attendanceDB));
}

// ==================== نظام الطباعة المتقدم ====================
function printCurrentTable() {
    let tableHtml = '';
    let title = '';
    let printDate = new Date().toLocaleDateString('ar-EG');

    // تحديد نوع التقرير بناءً على القسم الحالي
    if (currentSection === 'dashboard') {
        alert('لا يوجد جدول للطباعة في لوحة التحكم.');
        return;
    } 
    else if (currentSection === 'sales') {
        title = 'تقرير المبيعات';
        tableHtml = `
            <table style="width:100%; border-collapse:collapse; margin-top:20px;">
                <thead>
                    <tr>
                        <th>#</th><th>اسم الفاتورة</th><th>العميل</th><th>الهاتف</th><th>المنتج</th><th>الكود</th><th>الوحدة</th><th>الكمية</th><th>الإجمالي</th>
                    </tr>
                </thead>
                <tbody>
                    ${invoices.map((inv, i) => `
                    <tr>
                        <td>${i+1}</td>
                        <td>${inv.invoiceName}</td>
                        <td>${inv.customerName}</td>
                        <td>${inv.customerPhone}</td>
                        <td>${inv.productName}</td>
                        <td>${inv.productCode || '—'}</td>
                        <td>${inv.unit || '—'}</td>
                        <td>${inv.quantity}</td>
                        <td>${inv.total.toFixed(2)}</td>
                    </tr>
                    `).join('')}
                    <tr style="font-weight:bold; background:#f0f0f0;">
                        <td colspan="8" style="text-align:left;">الإجمالي الكلي:</td>
                        <td>${invoices.reduce((sum, inv) => sum + inv.total, 0).toFixed(2)}</td>
                    </tr>
                </tbody>
            </table>
        `;
    } 
    else if (currentSection === 'purchases') {
        title = 'تقرير المشتريات';
        tableHtml = `
            <table style="width:100%; border-collapse:collapse; margin-top:20px;">
                <thead>
                    <tr>
                        <th>#</th><th>اسم المنتج</th><th>الفئة</th><th>الوحدة</th><th>سعر الشراء</th><th>سعر البيع</th><th>الكمية</th><th>الإجمالي</th>
                    </tr>
                </thead>
                <tbody>
                    ${purchases.map((pur, i) => `
                    <tr>
                        <td>${i+1}</td>
                        <td>${pur.title}</td>
                        <td>${pur.category}</td>
                        <td>${pur.unit || '—'}</td>
                        <td>${pur.purchasePrice.toFixed(2)}</td>
                        <td>${pur.salePrice.toFixed(2)}</td>
                        <td>${pur.count}</td>
                        <td>${pur.total.toFixed(2)}</td>
                    </tr>
                    `).join('')}
                    <tr style="font-weight:bold; background:#f0f0f0;">
                        <td colspan="7" style="text-align:left;">إجمالي التكلفة:</td>
                        <td>${purchases.reduce((sum, pur) => sum + pur.total, 0).toFixed(2)}</td>
                    </tr>
                </tbody>
            </table>
        `;
    }
    else if (currentSection === 'inventory') {
        title = 'تقرير المخزون الحالي';
        tableHtml = `
            <table style="width:100%; border-collapse:collapse; margin-top:20px;">
                <thead>
                    <tr>
                        <th>كود الصنف</th><th>اسم الصنف</th><th>الفئة</th><th>الوحدة</th><th>سعر الشراء</th><th>سعر البيع</th><th>الكمية</th><th>القيمة</th>
                    </tr>
                </thead>
                <tbody>
                    ${products.map((prod) => `
                    <tr>
                        <td>${prod.productCode || prod.id}</td>
                        <td>${prod.title}</td>
                        <td>${prod.category || '—'}</td>
                        <td>${prod.unit || 'قطعة'}</td>
                        <td>${prod.purchasePrice.toFixed(2)}</td>
                        <td>${prod.salePrice.toFixed(2)}</td>
                        <td>${prod.count}</td>
                        <td>${(prod.purchasePrice * prod.count).toFixed(2)}</td>
                    </tr>
                    `).join('')}
                    <tr style="font-weight:bold; background:#f0f0f0;">
                        <td colspan="7" style="text-align:left;">إجمالي قيمة المخزون:</td>
                        <td>${products.reduce((sum, prod) => sum + (prod.purchasePrice * prod.count), 0).toFixed(2)}</td>
                    </tr>
                </tbody>
            </table>
        `;
    }
    else if (currentSection === 'employees') {
        title = 'تقرير الموظفين ومرتباتهم';
        tableHtml = `
            <table style="width:100%; border-collapse:collapse; margin-top:20px;">
                <thead>
                    <tr>
                        <th>#</th><th>الاسم</th><th>الرقم القومي</th><th>الهاتف</th><th>المهنة</th><th>المرتب الأساسي</th><th>المكافآت والحوافز</th><th>صافي الراتب</th>
                    </tr>
                </thead>
                <tbody>
                    ${employees.map((emp, i) => `
                    <tr>
                        <td>${i+1}</td>
                        <td>${emp.name}</td>
                        <td>${emp.nationalId}</td>
                        <td>${emp.phone}</td>
                        <td>${emp.job}</td>
                        <td>${emp.salary.toFixed(2)}</td>
                        <td>${((emp.incentives||0)+(emp.allowances||0)+(emp.bonuses||0)).toFixed(2)}</td>
                        <td>${emp.netSalary.toFixed(2)}</td>
                    </tr>
                    `).join('')}
                    <tr style="font-weight:bold; background:#f0f0f0;">
                        <td colspan="7" style="text-align:left;">إجمالي المرتبات:</td>
                        <td>${employees.reduce((sum, emp) => sum + emp.netSalary, 0).toFixed(2)}</td>
                    </tr>
                </tbody>
            </table>
        `;
    }
    else if (currentSection === 'attendance') {
        // طباعة الحضور والغياب بشكل خاص ومنسق
        const year = parseInt(document.getElementById('attYear').value);
        const month = parseInt(document.getElementById('attMonth').value);
        const daysCount = getDaysInMonth(year, month);
        const monthNames = ["يناير","فبراير","مارس","أبريل","مايو","يونيو","يوليو","أغسطس","سبتمبر","أكتوبر","نوفمبر","ديسمبر"];
        title = `سجل الحضور والغياب - ${monthNames[month]} ${year}`;

        // بناء رأس الجدول للطباعة
        let headHTML = '<tr><th style="width:50px;">#</th><th style="width:200px;">اسم الموظف</th>';
        for(let i=1; i<=daysCount; i++) headHTML += `<th style="width:30px; font-size:10px;">${i}</th>`;
        headHTML += '<th style="width:80px;">أيام الحضور</th><th style="width:80px;">أيام الغياب</th><th style="width:80px;">الخصم</th><th style="width:100px;">حالة الراتب</th></tr>';

        // بناء جسم الجدول للطباعة
        let bodyHTML = '';
        employees.forEach((emp, index) => {
            const displayIndex = index + 1;
            const recordKey = `${emp.id}_${year}_${month}`;
            const record = attendanceDB[recordKey] || { days: [], deduction: 0, paid: false, finalSalary: 0 };
            let presentCount = 0;
            let absentCount = 0;
            let rowHTML = `<td>${displayIndex}</td><td>${emp.name}</td>`;
            for(let i=1; i<=daysCount; i++) {
                const dayStatus = record.days[i];
                let cellContent = '';
                let color = 'black';
                if(dayStatus === 'present') { cellContent = '√'; presentCount++; color = 'green'; }
                else if(dayStatus === 'absent') { cellContent = 'X'; absentCount++; color = 'red'; }
                else { cellContent = '-'; color = '#ccc'; }
                rowHTML += `<td style="color:${color}; font-weight:bold; text-align:center;">${cellContent}</td>`;
            }
            rowHTML += `
                <td style="color:green; font-weight:bold;">${presentCount}</td>
                <td style="color:red; font-weight:bold;">${absentCount}</td>
                <td>${record.deduction.toFixed(2)}</td>
                <td>${record.paid ? 'تم التسليم' : 'لم يسلم'}</td>
            `;
            bodyHTML += `<tr>${rowHTML}</tr>`;
        });

        tableHtml = `
            <table style="width:100%; border-collapse:collapse; margin-top:20px; font-size:12px;">
                <thead><tr>${headHTML}</tr></thead>
                <tbody>${bodyHTML}</tbody>
            </table>
        `;
    }
    else if (currentSection === 'salesReturns') {
        title = 'تقرير مردودات المبيعات';
        tableHtml = `<table style="width:100%; border-collapse:collapse; margin-top:20px;"><thead><tr><th>#</th><th>اسم المنتج</th><th>الكود</th><th>الوحدة</th><th>سعر البيع</th><th>الكمية</th><th>التاريخ</th></tr></thead><tbody>${salesReturns.map((ret, i) => `<tr><td>${i+1}</td><td>${ret.productName}</td><td>${ret.productCode||'—'}</td><td>${ret.unit||'—'}</td><td>${ret.returnPrice.toFixed(2)}</td><td>${ret.quantity}</td><td>${ret.date}</td></tr>`).join('')}</tbody></table>`;
    }
    else if (currentSection === 'purchaseReturns') {
        title = 'تقرير مردودات المشتريات';
        tableHtml = `<table style="width:100%; border-collapse:collapse; margin-top:20px;"><thead><tr><th>#</th><th>اسم المنتج</th><th>الكود</th><th>الوحدة</th><th>سعر الشراء</th><th>الكمية</th><th>التاريخ</th></tr></thead><tbody>${purchaseReturns.map((ret, i) => `<tr><td>${i+1}</td><td>${ret.productName}</td><td>${ret.productCode||'—'}</td><td>${ret.unit||'—'}</td><td>${ret.returnPrice.toFixed(2)}</td><td>${ret.quantity}</td><td>${ret.date}</td></tr>`).join('')}</tbody></table>`;
    }
    else {
        alert('الميزة متاحة لجميع الجداول والقوائم.');
        return;
    }

    const printWindow = window.open('', '_blank');
    printWindow.document.write(`
        <html dir="rtl">
        <head>
            <meta charset="UTF-8">
            <title>${title}</title>
            <style>
                body { font-family: 'Cairo', Arial, sans-serif; direction: rtl; padding: 20px; background: white; color: black; }
                h2 { text-align: center; margin-bottom: 10px; border-bottom: 2px solid #333; padding-bottom: 10px; }
                .date-header { text-align: center; margin-bottom: 20px; color: #555; font-size: 14px; }
                table { width: 100%; border-collapse: collapse; margin-bottom: 20px; font-size: 13px; }
                th, td { border:1px solid #000; padding: 6px; text-align: center; }
                th { background-color: #eee; color: black; font-weight: bold; }
                tr:nth-child(even) { background-color: #f9f9f9; }
                /* تنسيق خاص لطباعة الحضور */
                .att-print-symbol { font-weight: bold; }
            </style>
        </head>
        <body>
            <h2>${title}</h2>
            <div class="date-header">تاريخ التقرير: ${printDate}</div>
            ${tableHtml}
        </body>
        </html>
    `);
    printWindow.document.close();
    printWindow.onload = () => { printWindow.print(); printWindow.close(); };
}

// ==================== أدوات عامة ====================
function sumByName() {
    const searchTerm = prompt('أدخل اسم المنتج للبحث:');
    if (!searchTerm) return;
    const term = searchTerm.trim().toLowerCase();
    let results = [];
    let totalQty = 0;
    let totalAmount = 0;
    let msg = '';
    if (currentSection === 'sales') {
        results = invoices.filter(inv => inv.productName.toLowerCase().includes(term));
        totalQty = results.reduce((sum, inv) => sum + inv.quantity, 0);
        totalAmount = results.reduce((sum, inv) => sum + inv.total, 0);
        msg = `نتائج البحث في المبيعات عن: "${searchTerm}"\nعدد الفواتير: ${results.length}\nإجمالي الكمية: ${totalQty}\nإجمالي المبلغ: ${totalAmount.toFixed(2)}`;
    } else { alert('هذه الميزة متاحة فقط في صفحات: المبيعات، المشتريات، المخزون.'); return; }
    if (results.length === 0) alert('لم يتم العثور على نتائج.'); else alert(msg);
}

function sumByCategory() {
    const searchTerm = prompt('أدخل اسم الفئة للبحث:');
    if (!searchTerm) return;
    const term = searchTerm.trim().toLowerCase();
    let results = [];
    let totalQty = 0;
    let totalAmount = 0;
    let msg = '';
    if (currentSection === 'purchases') {
        results = purchases.filter(pur => pur.category && pur.category.toLowerCase().includes(term));
        totalQty = results.reduce((sum, pur) => sum + pur.count, 0);
        totalAmount = results.reduce((sum, pur) => sum + pur.total, 0);
        msg = `نتائج البحث في المشتريات عن الفئة: "${searchTerm}"\nعدد الفواتير: ${results.length}\nإجمالي الكمية: ${totalQty}\nإجمالي التكلفة: ${totalAmount.toFixed(2)}`;
    } else if (currentSection === 'inventory') {
        results = products.filter(prod => prod.category && prod.category.toLowerCase().includes(term));
        totalQty = results.reduce((sum, prod) => sum + prod.count, 0);
        totalAmount = results.reduce((sum, prod) => sum + (prod.purchasePrice * prod.count), 0);
        msg = `نتائج البحث في المخترزون عن الفئة: "${searchTerm}"\nعدد المنتجات: ${results.length}\nإجمالي الكمية: ${totalQty}\nالقيمة الإجمالية: ${totalAmount.toFixed(2)}`;
    } else { alert('هذه الميزة متاحة فقط في صفحات: المبيعات، المشتريات، المخزون.'); return; }
    if (results.length === 0) alert('لم يتم العثور على نتائج.'); else alert(msg);
}

function handleInquiry() {
    const choice = prompt("اختر نوع الاستعلام:\n1 - استعلام عن موظف\n2 - استعلام عن عميل\n3 - استعلام عن منتج");
    if (!choice) return;
    if (choice === "1") {
        const searchTerm = prompt("أدخل اسم الموظف:"); if(!searchTerm) return;
        const term = searchTerm.trim().toLowerCase();
        const emp = employees.find(e => e.name.toLowerCase().includes(term));
        if(!emp) { alert("لم يتم العثور على موظف بهذا الاسم."); return; }
        const monthInquiry = prompt("أدخل رقم الشهر (1-12):"); if(!monthInquiry) return;
        const monthIdx = parseInt(monthInquiry) - 1; if(isNaN(monthIdx) || monthIdx < 0 || monthIdx > 11) { alert("رقم الشهر غير صحيح"); return; }
        const yearInquiry = prompt("أدخل السنة:", new Date().getFullYear()); if(!yearInquiry) return;
        const key = `${emp.id}_${yearInquiry}_${monthIdx}`;
        const record = attendanceDB[key] || { days: [], deduction: 0, paid: false, finalSalary: 0 };
        const daysInMonth = getDaysInMonth(yearInquiry, monthIdx);
        let presentCount = 0; let absentCount = 0;
        if(record.days) { for(let i=1; i<=daysInMonth; i++) { if(record.days[i] === 'present') presentCount++; if(record.days[i] === 'absent') absentCount++; } }
        alert(`نتيجة استعلام الموظف (${emp.name}) لشهر ${monthInquiry}/${yearInquiry}:\n--------------------------------\nالاسم: ${emp.name}\nالرقم القومي: ${emp.nationalId}\nالمرتب الأساسي: ${emp.salary.toFixed(2)}\nأيام الحضور: ${presentCount}\nأيام الغياب: ${absentCount}\nالخصومات المسجلة لهذا الشهر: ${record.deduction.toFixed(2)}\nحالة الراتب: ${record.paid ? 'تم التسليم' : 'لم يتم التسليم'}\n--------------------------------\nصافي الراتب المستحق: ${record.paid ? record.finalSalary.toFixed(2) : 'غير محسوب بعد'}`);
    } else if (choice === "2") {
        const searchTerm = prompt("أدخل اسم العميل:"); if(!searchTerm) return;
        const term = searchTerm.trim().toLowerCase();
        const clientMap = new Map();
        invoices.forEach(inv => {
            const key = inv.customerName.trim().toLowerCase();
            if (key.startsWith(term)) {
                if (!clientMap.has(key)) clientMap.set(key, { name: inv.customerName, phone: inv.customerPhone, total: 0, count: 0 });
                clientMap.get(key).total += inv.total;
                clientMap.get(key).count++;
            }
        });
        const matches = Array.from(clientMap.values());
        if (matches.length === 0) { alert("لم يتم العثور على عميل بهذا الاسم."); return; }
        let msg = `نتائج البحث (${matches.length} عميل):\n`;
        matches.forEach(c => { msg += `الاسم: ${c.name}\nالهاتف: ${c.phone}\nعدد الفواتير: ${c.count}\nإجمالي المبلغ: ${c.total.toFixed(2)}\n\n`; });
        alert(msg);
    } else if (choice === "3") {
        const searchTerm = prompt("أدخل اسم المنتج:"); if(!searchTerm) return;
        const term = searchTerm.trim().toLowerCase();
        const matches = products.filter(p => p.title.toLowerCase().includes(term));
        if(matches.length === 0) { alert("لم يتم العثور على منتج."); return; }
        let msg = `نتائج البحث (${matches.length} منتج):\n`;
        matches.forEach(p => { msg += `الاسم: ${p.title}\nالكود: ${p.productCode || '—'}\nالفئة: ${p.category || '—'}\nالكمية: ${p.count}\nسعر البيع: ${p.salePrice.toFixed(2)}\n\n`; });
        alert(msg);
    } else { alert("اختيار غير صحيح."); }
}

// ==================== تصدير واستيراد البيانات (محسّن) ====================
function exportData() {
    const data = {
        user: JSON.parse(localStorage.getItem('erp_user')) || null,
        products: JSON.parse(localStorage.getItem('erp_products')) || [],
        deleted: JSON.parse(localStorage.getItem('erp_deleted')) || [],
        invoices: JSON.parse(localStorage.getItem('erp_invoices')) || [],
        purchases: JSON.parse(localStorage.getItem('erp_purchases')) || [],
        salesReturns: JSON.parse(localStorage.getItem('erp_sales_returns')) || [],
        purchaseReturns: JSON.parse(localStorage.getItem('erp_purchase_returns')) || [],
        employees: JSON.parse(localStorage.getItem('erp_employees')) || [],
        // تصدير سجل الحضور ككامل (Object)
        attendance: JSON.parse(localStorage.getItem('erp_attendance')) || {},
        version: "2.0"
    };
    const dataStr = JSON.stringify(data, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'erp_data_full_backup.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

function importMultipleFiles(event) {
    const files = Array.from(event.target.files);
    if (files.length === 0) return;
    
    let allData = {
        products: [], deleted: [], invoices: [], purchases: [], 
        salesReturns: [], purchaseReturns: [], employees: [], 
        attendance: {} // الحضور هو كائن (Object) وليس مصفوفة
    };
    let processedCount = 0;

    files.forEach(file => {
        const reader = new FileReader();
        reader.onload = function(e) {
            try {
                const data = JSON.parse(e.target.result);
                
                // دمج المصفوفات (Arrays)
                if (Array.isArray(data.products)) allData.products.push(...data.products);
                if (Array.isArray(data.deleted)) allData.deleted.push(...data.deleted);
                if (Array.isArray(data.invoices)) allData.invoices.push(...data.invoices);
                if (Array.isArray(data.purchases)) allData.purchases.push(...data.purchases);
                if (Array.isArray(data.salesReturns)) allData.salesReturns.push(...data.salesReturns);
                if (Array.isArray(data.purchaseReturns)) allData.purchaseReturns.push(...data.purchaseReturns);
                if (Array.isArray(data.employees)) allData.employees.push(...data.employees);
                
                // دمج بيانات الحضور (Objects Merge)
                // نستخدم Object.assign أو Spread operator لدمج الكائنات
                if (data.attendance && typeof data.attendance === 'object') {
                    allData.attendance = { ...allData.attendance, ...data.attendance };
                }

                processedCount++;
                if (processedCount === files.length) {
                    // إلغاء تكرار البيانات للمصفوفات
                    const uniqueProducts = Array.from(new Map(allData.products.map(p => [p.id, p])).values());
                    const uniqueDeleted = Array.from(new Map(allData.deleted.map(d => [d.id, d])).values());
                    const uniqueInvoices = Array.from(new Map(allData.invoices.map(i => [i.id, i])).values());
                    const uniquePurchases = Array.from(new Map(allData.purchases.map(p => [p.id, p])).values());
                    const uniqueSalesReturns = Array.from(new Map(allData.salesReturns.map(r => [r.id, r])).values());
                    const uniquePurchaseReturns = Array.from(new Map(allData.purchaseReturns.map(r => [r.id, r])).values());
                    const uniqueEmployees = Array.from(new Map(allData.employees.map(e => [e.id, e])).values());
                    
                    // تحديث المتغيرات العامة
                    products = uniqueProducts; 
                    deletedProducts = uniqueDeleted; 
                    invoices = uniqueInvoices; 
                    purchases = uniquePurchases; 
                    salesReturns = uniqueSalesReturns; 
                    purchaseReturns = uniquePurchaseReturns; 
                    employees = uniqueEmployees; 
                    attendanceDB = allData.attendance; // الاستبدال ببيانات الحضور المجمعة
                    
                    saveData();
                    alert(`تم استيراد ${files.length} ملف(ات) بنجاح! بما في ذلك بيانات الموظفين والحضور.`);
                    renderLoginUI();
                }
            } catch (err) { 
                alert('خطأ في أحد الملفات! تأكد أنها ملفات JSON صالحة.'); 
                console.error(err); 
            }
        };
        reader.readAsText(file);
    });
}

// ==================== تهيئة الأحداث ====================
document.getElementById('createPurchaseBtn').addEventListener('click', createPurchase);
document.getElementById('savePurchaseReturnBtn').addEventListener('click', savePurchaseReturn);
document.getElementById('saveInvoiceBtn').addEventListener('click', saveInvoice);
document.getElementById('saveSalesReturnBtn').addEventListener('click', saveSalesReturn);
document.getElementById('saveEmployeeBtn').addEventListener('click', saveEmployee);
document.getElementById('clearDataBtn').addEventListener('click', function() {
    if (confirm('سيتم مسح جميع البيانات نهائياً! هل أنت متأكد؟')) {
        localStorage.clear(); userData = null; location.reload();
    }
});
document.getElementById('printCurrentBtn').addEventListener('click', printCurrentTable);
document.getElementById('sumByNameBtn').addEventListener('click', sumByName);
document.getElementById('sumByCategoryBtn').addEventListener('click', sumByCategory);
document.getElementById('inquiryBtn').addEventListener('click', handleInquiry);
document.getElementById('exportDataBtn').addEventListener('click', exportData);
document.getElementById('importDataBtn').addEventListener('click', () => { document.getElementById('importFile').click(); });
document.getElementById('importFile').addEventListener('change', importMultipleFiles);

// تشغيل التطبيق
renderLoginUI();

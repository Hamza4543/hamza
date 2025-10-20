// ...existing code...
// واجهة بسيطة للتعامل مع الأزرار ونموذج الطلب

function qs(sel, ctx=document) { return ctx.querySelector(sel); }
function qsa(sel, ctx=document) { return Array.from(ctx.querySelectorAll(sel)); }

const orderSection = qs('#order-section');
const orderForm = qs('#order-form');
const boxSizeInput = qs('#boxSize');
const messageDiv = qs('#message');
const cancelBtn = qs('#cancel');

qsa('.add-btn').forEach(btn => {
  btn.addEventListener('click', (e) => {
    const size = btn.dataset.size;
    const qtyInput = btn.closest('.card').querySelector('.qty');
    const qty = qtyInput ? Number(qtyInput.value || 1) : 1;
    openOrderForm(size, qty);
  });
});

function openOrderForm(size, qty) {
  orderSection.classList.remove('hidden');
  boxSizeInput.value = size;
  qs('#quantity').value = qty;
  window.scrollTo({ top: orderSection.offsetTop - 20, behavior: 'smooth' });
}

cancelBtn.addEventListener('click', () => {
  orderSection.classList.add('hidden');
  messageDiv.textContent = '';
});

// ...existing code...
orderForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  messageDiv.textContent = 'جارٍ إرسال الطلب...';

  const payload = {
    name: qs('#name').value.trim(),
    phone: qs('#phone').value.trim(),
    address: qs('#address').value.trim(),
    boxSize: qs('#boxSize').value,
    quantity: Number(qs('#quantity').value) || 1,
    notes: qs('#notes').value.trim()
  };

  // Basic validation
  if (!payload.name || !payload.phone || !payload.address) {
    messageDiv.textContent = 'يرجى ملء الاسم والهاتف والعنوان.';
    return;
  }

  try {
    const res = await fetch('/api/order', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    let data = null;
    try { data = await res.json(); } catch (_) { /* ignore JSON parse errors */ }

    if (res.ok) {
      messageDiv.textContent = (data && (data.message || data.success)) || 'تم إرسال الطلب بنجاح. سنتواصل معك قريبًا.';
      orderForm.reset();
      orderSection.classList.add('hidden');
      // Optional: clear message after a short delay
      setTimeout(() => { messageDiv.textContent = ''; }, 5000);
    } else {
      messageDiv.textContent = (data && (data.error || data.message)) || 'حدث خطأ أثناء إرسال الطلب.';
    }
  } catch (err) {
    console.error(err);
    messageDiv.textContent = 'فشل الاتصال بالخادم. حاول مرة أخرى.';
  }
});
// ...existing code...
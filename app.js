const API_URL = 'https://script.google.com/macros/s/AKfycbwAi5aH6rqjJMWcFir48HPWQ0843wI-SqQUdkcuMNwZne9hoplpg_OjjGdBfA7dkuPelA/exec';

function showToast(msg) {
  const toast = document.getElementById('toast');
  toast.textContent = msg;
  toast.classList.remove('hidden');
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => toast.classList.add('hidden'), 4000);
}

function getPin() {
  return document.getElementById('staffPin').value.trim();
}

function formatRp(num) {
  return 'Rp' + Number(num || 0).toLocaleString('id-ID');
}

async function postApi(payload) {
  const res = await fetch(API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ ...payload, pin: getPin() })
  });
  const text = await res.text();
  try {
    return JSON.parse(text);
  } catch (err) {
    throw new Error('Respons server tidak valid. Cek izin akses Web App Apps Script (harus Anyone).');
  }
}

// Tab switching
document.querySelectorAll('.tab-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tab-btn').forEach((b) => b.classList.remove('active'));
    document.querySelectorAll('.tab-panel').forEach((p) => p.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById(btn.dataset.tab).classList.add('active');
  });
});

// Cari member
document.getElementById('btnSearch').addEventListener('click', async () => {
  const phone = document.getElementById('searchPhone').value.trim();
  if (!phone) return showToast('Masukkan nomor HP member.');

  const btn = document.getElementById('btnSearch');
  btn.disabled = true;
  btn.textContent = 'Mencari...';

  try {
    const res = await fetch(`${API_URL}?action=searchMember&phone=${encodeURIComponent(phone)}`);
    const data = await res.json();
    const box = document.getElementById('memberResult');
    box.classList.remove('hidden');

    if (!data.ok) {
      box.innerHTML = `<span>${data.message}</span>`;
      return;
    }

    const m = data.member;
    document.getElementById('txPhone').value = m.mobileNumber;
    document.getElementById('rdMemberId').value = m.memberId;

    box.innerHTML = `
      <strong>${m.memberName}</strong> (${m.memberId}) — Status: <strong>${m.status}</strong><br/>
      Saldo Reward: <strong>${formatRp(m.remainingBalance)}</strong> |
      Visit Siklus Ini: <strong>${m.totalVisit} / 10</strong>
      ${m.freeBeverageEligible ? '<span class="badge-ok"> • Eligible Free Selected Beverage!</span>' : ''}<br/>
      Total Transaksi: ${m.totalTransaction} | Total Spending: ${formatRp(m.totalSpending)}
    `;
  } catch (err) {
    showToast(err.message || 'Gagal menghubungi server.');
  } finally {
    btn.disabled = false;
    btn.textContent = 'Cari';
  }
});

// Registrasi member
document.getElementById('formReg').addEventListener('submit', async (e) => {
  e.preventDefault();
  const btn = e.target.querySelector('button[type="submit"]');
  btn.disabled = true;
  btn.textContent = 'Menyimpan...';

  try {
    const res = await postApi({
      action: 'registerMember',
      memberName: document.getElementById('regName').value,
      mobileNumber: document.getElementById('regPhone').value,
      birthday: document.getElementById('regBirthday').value,
      staffName: document.getElementById('regStaff').value
    });
    showToast(res.ok ? `${res.message} ID: ${res.memberId}` : res.message);
    if (res.ok) e.target.reset();
  } catch (err) {
    showToast(err.message || 'Gagal menyimpan registrasi.');
  } finally {
    btn.disabled = false;
    btn.textContent = 'Daftarkan Member';
  }
});

// Catat transaksi
document.getElementById('formTx').addEventListener('submit', async (e) => {
  e.preventDefault();
  const btn = e.target.querySelector('button[type="submit"]');
  btn.disabled = true;
  btn.textContent = 'Menyimpan...';

  try {
    const res = await postApi({
      action: 'recordTransaction',
      mobileNumber: document.getElementById('txPhone').value,
      receiptNumber: document.getElementById('txReceipt').value,
      transactionAmount: Number(document.getElementById('txAmount').value),
      staffName: document.getElementById('txStaff').value
    });
    if (res.ok) {
      const s = res.summary;
      showToast(`Tersimpan! Reward +${formatRp(s.rewardEarned)}, Visit +${s.visitEarned} (Total ${s.totalVisit}/10), Saldo ${formatRp(s.remainingBalance)}`);
      e.target.reset();
    } else {
      showToast(res.message);
    }
  } catch (err) {
    showToast(err.message || 'Gagal menyimpan transaksi.');
  } finally {
    btn.disabled = false;
    btn.textContent = 'Simpan Transaksi';
  }
});

// Redeem reward
document.getElementById('formRedeem').addEventListener('submit', async (e) => {
  e.preventDefault();
  const btn = e.target.querySelector('button[type="submit"]');
  btn.disabled = true;
  btn.textContent = 'Memproses...';

  try {
    const res = await postApi({
      action: 'redeemReward',
      memberId: document.getElementById('rdMemberId').value,
      redemptionType: document.getElementById('rdType').value,
      receiptNumber: document.getElementById('rdReceipt').value,
      rewardUsed: Number(document.getElementById('rdAmount').value || 0),
      beverageName: document.getElementById('rdBeverage').value,
      staffName: document.getElementById('rdStaff').value
    });
    showToast(res.message);
    if (res.ok) e.target.reset();
  } catch (err) {
    showToast(err.message || 'Gagal memproses redemption.');
  } finally {
    btn.disabled = false;
    btn.textContent = 'Proses Redemption';
  }
});
/* Bangladesh division → district → upazila checkout selector.
   Data: Open Admin Data, CC-BY-4.0. https://github.com/open-admin-data/bangladesh-administrative-divisions */
(() => {
  const $ = id => document.getElementById(id);
  const division = $('addressDivision'), district = $('addressDistrict'), upazila = $('addressUpazila');
  if (!division || !district || !upazila) return;
  let hierarchy = [];
  const status = $('addressDataStatus');
  // The option value always remains the canonical location ID. Only labels change.
  const localizedOption = (en, bn, value) => {
    const option = new Option(en || bn, value);
    option.dataset.orEn = en || bn; option.dataset.orBn = bn || en;
    if (document.documentElement.lang === 'bn') option.textContent = option.dataset.orBn;
    return option;
  };
  const setOptions = (select, rows, placeholder) => {
    select.replaceChildren(new Option(placeholder, ''));
    rows.forEach(row => select.add(localizedOption(row.name.en, row.name.local, row.id)));
    select.disabled = rows.length === 0;
  };
  const selected = (rows, id) => rows.find(row => row.id === id);
  const updateAddress = () => {
    const hidden = $('deliveryAddressValue');
    if (hidden) hidden.value = window.buildBangladeshDeliveryAddress() || '';
  };
  $('checkoutForm')?.addEventListener('reset', () => {
    setTimeout(() => {
      division.value = ''; setOptions(district, [], 'Select division first');
      setOptions(upazila, [], 'Select district first');
      const village = $('addressVillage'); if (village) village.value = '';
      const extra = $('addressExtra'); if (extra) extra.value = '';
      const manual = $('addressManualText'); if (manual) manual.value = '';
      const hidden = $('deliveryAddressValue'); if (hidden) hidden.value = '';
    }, 0);
  });
  division.addEventListener('change', () => {
    const d = selected(hierarchy, division.value);
    setOptions(district, d?.district || [], 'Select district');
    setOptions(upazila, [], 'Select district first');
    updateAddress();
  });
  district.addEventListener('change', () => {
    const d = selected(hierarchy, division.value);
    const z = selected(d?.district || [], district.value);
    setOptions(upazila, z?.upazila || [], 'Select upazila');
    updateAddress();
  });
  [upazila, $('addressVillage'), $('addressExtra'), $('addressManualText')].filter(Boolean).forEach(el => {
    el.addEventListener('change', updateAddress);
    el.addEventListener('input', updateAddress);
  });
  window.buildBangladeshDeliveryAddress = () => {
    const manual = $('addressManualText');
    if (manual && !$('addressManualFallback').hidden && manual.value.trim().length >= 8) return `বাংলাদেশ, ${manual.value.trim()}`;
    const div = selected(hierarchy, division.value);
    const dist = selected(div?.district || [], district.value);
    const upa = selected(dist?.upazila || [], upazila.value);
    const village = $('addressVillage')?.value.trim();
    if (!div || !dist || !upa || !village) return '';
    const extra = $('addressExtra')?.value.trim();
    return ['বাংলাদেশ', div.name.local, dist.name.local, upa.name.local, village, extra].filter(Boolean).join(', ');
  };
  fetch('https://raw.githubusercontent.com/open-admin-data/bangladesh-administrative-divisions/main/data/hierarchy.json', {cache: 'force-cache'})
    .then(response => { if (!response.ok) throw new Error('Location list request failed'); return response.json(); })
    .then(payload => {
      hierarchy = Array.isArray(payload.data) ? payload.data : [];
      if (!hierarchy.length) throw new Error('Location data is empty');
      setOptions(division, hierarchy, 'Select division');
      status.textContent = `Choose from ${hierarchy.length} divisions of Bangladesh.`;
      status.dataset.ready = 'true';
    })
    .catch(() => {
      status.textContent = 'Location list could not load. Enter your full address below.';
      $('addressManualFallback').hidden = false;
      division.disabled = district.disabled = upazila.disabled = true;
      division.required = district.required = upazila.required = false;
      const village = $('addressVillage'); if (village) village.required = false;
      const manual = $('addressManualText'); if (manual) manual.required = true;
    });
})();

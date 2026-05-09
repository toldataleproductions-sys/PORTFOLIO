document.addEventListener('DOMContentLoaded', () => {
  const endpoint = 'https://script.google.com/macros/s/AKfycbyUwQP1IAewTETT_rk35Vid_K1Iu2RDHizvYEMYzBGEHBjM7pmuq3s9yYreQyWhUc_jMA/exec';
  const form = document.getElementById('contactForm');
  if (!form) return;

  const businessNameRow = document.getElementById('businessNameRow');
  const clientTypeRadios = Array.from(form.querySelectorAll('[name="clientType"]'));
  const messageBox = document.getElementById('formMessage');
  const submitBtn = form.querySelector('button[type="submit"]');

  function updateBusinessRow() {
    const isBusiness = form.clientType.value === 'business';
    businessNameRow.classList.toggle('hidden', !isBusiness);
    if (!isBusiness) {
      form.businessName.value = '';
    }
  }

  clientTypeRadios.forEach(radio => radio.addEventListener('change', updateBusinessRow));
  updateBusinessRow();

  function showMessage(text, type = 'info') {
    messageBox.textContent = text;
    messageBox.style.color = type === 'error' ? '#b03939' : '#1c1410';
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();

    const payload = {
      name: form.name.value.trim(),
      clientType: form.clientType.value,
      businessName: form.businessName.value.trim(),
      service: form.service.value,
      meetingDateTime: form.meetingDateTime.value,
      email: form.email.value.trim(),
      phone: form.phone.value.trim(),
      message: form.message.value.trim(),
      page: 'Contact page',
      userAgent: navigator.userAgent,
    };

    if (!payload.name || !payload.clientType || !payload.service || !payload.meetingDateTime || !payload.email || !payload.phone) {
      showMessage('Please fill in the required fields before sending.', 'error');
      return;
    }

    if (payload.clientType === 'business' && !payload.businessName) {
      showMessage('Please enter your business name.', 'error');
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = 'sending…';

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      const responseText = await response.text();
      let result;

      try {
        result = JSON.parse(responseText);
      } catch (parseError) {
        console.warn('contact.js: endpoint returned non-JSON response', responseText, parseError);
        result = { success: response.ok, responseText };
      }

      if (response.ok && result.success) {
        showMessage('Thanks! Your inquiry was sent. I’ll reach out soon.', 'success');
        form.reset();
        updateBusinessRow();
      } else {
        console.error('Contact submission failed', {
          status: response.status,
          statusText: response.statusText,
          responseText,
          result,
        });
        showMessage(
          'Submission failed. Make sure the Google Apps Script web app is deployed for anyone, then try again or email toldataleproductions@gmail.com.',
          'error'
        );
      }
    } catch (error) {
      console.error('Contact form error', error);
      showMessage(
        'Submission failed. Check browser console for CORS or permission issues, or email toldataleproductions@gmail.com.',
        'error'
      );
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'send inquiry';
    }
  });
});

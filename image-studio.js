(() => {
  const form = document.getElementById("xinImageForm");
  if (!form) return;
  const promptInput = document.getElementById("xinImagePrompt");
  const ratioInput = document.getElementById("xinImageRatio");
  const styleInput = document.getElementById("xinImageStyle");
  const fileInput = document.getElementById("xinImageReference");
  const generateButton = document.getElementById("xinImageGenerate");
  const status = document.getElementById("xinImageStatus");
  const result = document.getElementById("xinImageResult");
  const preview = document.getElementById("xinImagePreview");
  const download = document.getElementById("xinImageDownload");
  const clearButton = document.getElementById("xinImageClear");

  function setStatus(message, isError = false) {
    status.textContent = message;
    status.classList.toggle("is-error", isError);
  }

  function getSession() {
    return window.xinCurrentSession || null;
  }

  function fileToDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ""));
      reader.onerror = () => reject(new Error("Gagal membaca gambar."));
      reader.readAsDataURL(file);
    });
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const session = getSession();
    const prompt = promptInput.value.trim();
    const file = fileInput.files && fileInput.files[0];

    if (!session?.access_token) {
      document.getElementById("authLoginBtn").click();
      setStatus("Login dulu untuk menggunakan Image Studio.", true);
      return;
    }
    if (!prompt) {
      setStatus("Tulis deskripsi gambar terlebih dahulu.", true);
      promptInput.focus();
      return;
    }
    if (file && (!/^image\/(png|jpeg|webp)$/.test(file.type) || file.size > 3 * 1024 * 1024)) {
      setStatus("Gunakan PNG, JPG, atau WEBP maksimal 3 MB.", true);
      return;
    }

    generateButton.disabled = true;
    generateButton.textContent = "Sedang membuat…";
    result.hidden = true;
    setStatus("Xen sedang membuat gambar. Proses ini bisa memerlukan waktu...");

    try {
      const image = file ? await fileToDataUrl(file) : null;
      const response = await fetch("/api/image", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + session.access_token,
        },
        body: JSON.stringify({
          prompt,
          style: styleInput.value,
          aspectRatio: ratioInput.value,
          image,
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Gagal membuat gambar.");
      if (!data.image) throw new Error("API tidak mengembalikan gambar.");
      preview.src = data.image;
      download.href = data.image;
      result.hidden = false;
      setStatus("Gambar berhasil dibuat!");
    } catch (error) {
      setStatus(error.message || "Terjadi kesalahan saat membuat gambar.", true);
    } finally {
      generateButton.disabled = false;
      generateButton.textContent = "Buat gambar";
    }
  });

  clearButton.addEventListener("click", () => {
    preview.removeAttribute("src");
    download.removeAttribute("href");
    result.hidden = true;
    setStatus("Preview dibersihkan.");
  });

  window.addEventListener("xin-auth-session", (event) => {
    if (event.detail?.session?.access_token) {
      setStatus("Siap membuat gambar. Tulis prompt kamu!");
    } else {
      setStatus("Masuk untuk membuat gambar.");
    }
  });
  if (getSession()?.access_token) setStatus("Siap membuat gambar. Tulis prompt kamu!");
})();

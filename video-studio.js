(() => {
  const form = document.getElementById("xinVideoForm");
  if (!form) return;

  const promptInput = document.getElementById("xinVideoPrompt");
  const modelInput = document.getElementById("xinVideoModel");
  const durationInput = document.getElementById("xinVideoDuration");
  const ratioInput = document.getElementById("xinVideoRatio");
  const imageUrlInput = document.getElementById("xinVideoImageUrl");
  const generateButton = document.getElementById("xinVideoGenerate");
  const status = document.getElementById("xinVideoStatus");
  const result = document.getElementById("xinVideoResult");
  const preview = document.getElementById("xinVideoPreview");
  const download = document.getElementById("xinVideoDownload");
  const clearButton = document.getElementById("xinVideoClear");
  let currentVideoUrl = "";

  function setStatus(message, isError = false) {
    status.textContent = message;
    status.classList.toggle("is-error", isError);
  }

  function getSession() {
    return window.xinCurrentSession || null;
  }

  let active = null, owner = getSession()?.user?.id;
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (active) return;
    const session = getSession();
    const prompt = promptInput.value.trim();
    const imageUrl = imageUrlInput.value.trim();

    if (!session?.access_token) {
      document.getElementById("authLoginBtn").click();
      setStatus("Login dulu untuk menggunakan Video Studio.", true);
      return;
    }
    if (!prompt) {
      setStatus("Tulis deskripsi video terlebih dahulu.", true);
      promptInput.focus();
      return;
    }
    if (imageUrl && !imageUrl.startsWith("https://")) {
      setStatus("URL gambar harus diawali https://", true);
      return;
    }

    active = new AbortController();
    const timer = setTimeout(() => active?.abort("timeout"), 120000);
    generateButton.disabled = true;
    generateButton.textContent = "Sedang membuat video…";
    result.hidden = true;
    setStatus(
      "Xen sedang membuat video. Proses ini bisa memerlukan waktu cukup lama. Jangan tutup halaman dulu...",
    );

    try {
      const response = await fetch("/api/video", {
        method: "POST",
        signal: active.signal,
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + session.access_token,
        },
        body: JSON.stringify({
          prompt,
          model: modelInput.value,
          duration: Number(durationInput.value),
          aspectRatio: ratioInput.value,
          imageUrl: imageUrl || null,
        }),
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || "Gagal membuat video.");
      }

      const videoBlob = await response.blob();
      if (active.signal.aborted) return;
      if (!videoBlob.type.startsWith("video/")) throw Error("Format video belum didukung.");
      if (!videoBlob.size) throw new Error("File video kosong.");
      if (currentVideoUrl) URL.revokeObjectURL(currentVideoUrl);
      currentVideoUrl = URL.createObjectURL(videoBlob);
      preview.src = currentVideoUrl;
      download.href = currentVideoUrl;
      result.hidden = false;
      setStatus("Video berhasil dibuat! Kamu bisa preview atau download MP4.");
      preview.load();
    } catch (error) {
      if (active.signal.reason === "timeout") setStatus("Waktu tunggu habis. Coba lagi.",true);
      else if (!active.signal.aborted) setStatus(error.message || "Permintaan belum berhasil.", true);
    } finally {
      clearTimeout(timer);
      active = null;
      generateButton.disabled = false;
      generateButton.textContent = "Buat video";
    }
  });

  clearButton.addEventListener("click", () => {
    active?.abort();
    preview.pause();
    preview.removeAttribute("src");
    download.removeAttribute("href");
    if (currentVideoUrl) URL.revokeObjectURL(currentVideoUrl);
    currentVideoUrl = "";
    result.hidden = true;
    setStatus("Preview dibersihkan.");
  });

  window.addEventListener("xin-auth-session", (event) => {
    const next = event.detail?.session?.user?.id;
    if (owner === next) return;
    if (owner) { clearButton.click(); form.reset(); }
    owner = next;
    if (event.detail?.session?.access_token) {
      setStatus("Siap membuat video. Tulis prompt kamu!");
    } else {
      setStatus("Masuk untuk membuat video.");
    }
  });
  if (getSession()?.access_token) setStatus("Siap membuat video. Tulis prompt kamu!");
})();

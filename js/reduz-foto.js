// Abre e reduz fotos no navegador antes de enviar pro Storage (galeria e padrinhos).
export async function abreImagem(arquivo) {
  // createImageBitmap já respeita a rotação do celular (EXIF)
  if ("createImageBitmap" in window) {
    try { return await createImageBitmap(arquivo, { imageOrientation: "from-image" }); } catch { /* tenta do outro jeito */ }
  }
  const url = URL.createObjectURL(arquivo);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    return img;
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function reduz(imagem, { lado, qualidade }) {
  const w = imagem.width, h = imagem.height;
  const escala = Math.min(1, lado / Math.max(w, h));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(w * escala);
  canvas.height = Math.round(h * escala);
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#fff"; // PNG com fundo transparente vira branco no JPEG
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(imagem, 0, 0, canvas.width, canvas.height);
  return new Promise((ok, erro) =>
    canvas.toBlob((b) => (b ? ok(b) : erro(new Error("não consegui converter"))), "image/jpeg", qualidade)
  );
}


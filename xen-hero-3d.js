(() => {
  const orb = document.getElementById("xenHeroOrb");
  const holder = document.getElementById("xenOrbTiles");
  if (!orb || !holder) return;
  const count = 84;
  for (let i = 0; i < count; i++) {
    const y = 1 - (i / (count - 1)) * 2;
    const radius = Math.sqrt(1 - y * y);
    const angle = Math.PI * (3 - Math.sqrt(5)) * i;
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;
    const tile = document.createElement("span");
    tile.className = "xen-orb-tile";
    const yaw = Math.atan2(x, z) * 180 / Math.PI;
    const pitch = Math.asin(y) * 180 / Math.PI;
    const depth = 135;
    tile.style.transform = "rotateY(" + yaw + "deg) rotateX(" + (-pitch) + "deg) translateZ(" + depth + "px)";
    tile.style.animationDelay = (-i * .035) + "s";
    holder.appendChild(tile);
  }
  let pointerX = 0, pointerY = 0, frame = 0;
  const stage = orb.closest(".xen-orb-stage");
  if (stage && matchMedia("(pointer:fine)").matches) {
    stage.addEventListener("pointermove", event => {
      const r = stage.getBoundingClientRect();
      pointerX = ((event.clientX - r.left) / r.width - .5) * 12;
      pointerY = ((event.clientY - r.top) / r.height - .5) * -12;
      if (frame) cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        orb.style.setProperty("--xen-pointer-x", pointerX + "deg");
        orb.style.setProperty("--xen-pointer-y", pointerY + "deg");
        orb.style.animation = "none";
        orb.style.transform = "translateY(-5px) rotateX(" + (pointerY - 8) + "deg) rotateY(" + (pointerX - 12) + "deg)";
      });
    }, { passive: true });
    stage.addEventListener("pointerleave", () => {
      orb.style.animation = "";
      orb.style.transform = "";
    }, { passive: true });
  }
})();
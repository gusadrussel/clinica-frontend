import { useEffect } from "react";

export function useVisionGlow() {
  useEffect(() => {
    let intensity = 0.08;
    let timeout;

    const move = (e) => {
      const x = e.clientX;
      const y = e.clientY;

      document.documentElement.style.setProperty("--x", `${x}px`);
      document.documentElement.style.setProperty("--y", `${y}px`);

      intensity = 0.35;

      clearTimeout(timeout);
      timeout = setTimeout(() => {
        intensity = 0.08;
      }, 120);
    };

    window.addEventListener("mousemove", move);

    const animate = () => {
      intensity += (0.08 - intensity) * 0.06;
      document.documentElement.style.setProperty("--intensity", intensity);

      requestAnimationFrame(animate);
    };

    animate();

    return () => window.removeEventListener("mousemove", move);
  }, []);
}
import { initShader } from './shader.js';
import { initMotion } from './motion.js';
import { initInteractive } from './interactive.js';

function bootstrap() {
  initShader();
  initMotion();
  initInteractive();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap);
} else {
  bootstrap();
}

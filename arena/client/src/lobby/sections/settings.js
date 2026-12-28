import { el } from '../../dom.js';
import { settingsForm } from '../../settings-form.js';
export default {
  id: 'settings', label: 'Configurações', title: 'Configurações', rig: 'wide', hidden: true,
  render(app) { const n = el('<div><button class="link" data-help>Como jogar</button></div>'); n.prepend(settingsForm(app, () => app.editControls())); n.querySelector('[data-help]').onclick = () => app.openHelp(); return n; },
};

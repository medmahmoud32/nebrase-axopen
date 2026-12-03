import './style.css';
import { onRouteChange, parseHash } from './router';
import { initMuseumView, renderLocation, renderShell } from './ui/museumView';
import { VisitUI } from './ui/visitPanel';
import { $ } from './ui/dom';

renderShell($('#app'));
initMuseumView(parseHash);
renderLocation(parseHash(), false);

const visit = new VisitUI(parseHash);
visit.renderBadges();

onRouteChange((loc) => {
  renderLocation(loc);
  visit.setLocation(loc);
});

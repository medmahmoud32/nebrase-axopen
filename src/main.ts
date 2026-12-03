import './style.css';
import { onRouteChange, parseHash } from './router';
import { initMuseumView, renderLocation, renderShell } from './ui/museumView';
import { $ } from './ui/dom';

renderShell($('#app'));
initMuseumView(parseHash);
renderLocation(parseHash(), false);
onRouteChange((loc) => renderLocation(loc));

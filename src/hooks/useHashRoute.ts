import { useCallback, useEffect, useState } from 'react';
import { hashToRoute, routeToHash, type Route } from '../layouts/AppLayout';

/** Hash routing so direct links like #/leads/<id> work on any static host.
 *  Scope is still checked on the page (and by RLS in Supabase mode). */
export function useHashRoute() {
  const [route, setRoute] = useState<Route>(() => hashToRoute(window.location.hash));
  useEffect(() => {
    const onChange = () => setRoute(hashToRoute(window.location.hash));
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  const navigate = useCallback((r: Route) => {
    const hash = routeToHash(r);
    if (window.location.hash === hash) setRoute(r);
    else window.location.hash = hash;
  }, []);
  return { route, navigate };
}

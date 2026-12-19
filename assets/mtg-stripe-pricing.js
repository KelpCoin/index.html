/* Provider-verified MTG price and checkout contract.
 * Never use buyer data, price inference or an arbitrary URL as payment authority.
 * A completed Stripe Link can become inactive after one sale; Stripe remains the
 * final live checkout admission gate. Only provider-verified ID/price pairs ship.
 */
(function(root,factory){
 const api=factory();
 if(typeof module==='object' && module.exports)module.exports=api;
 else root.MTGStripePricing=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const safeLink=url=>typeof url==='string' && /^https:\/\/buy\.stripe\.com\/[A-Za-z0-9]+$/.test(url);
 function resolve(listing,canonical){
  const fail=(reason)=>({status:'HELD',price_label:'Price unavailable / check listing',checkout_url:null,reason});
  if(!listing||!canonical||listing.id!==canonical.id||String(listing.silo)!=='mtg')return fail('CATALOG_AUTHORITY_MISMATCH');
  if(String(listing.currency).toLowerCase()!=='nzd'||String(canonical.currency).toLowerCase()!=='nzd')return fail('CURRENCY_MISMATCH');
  const l=Number(listing.price),c=Number(canonical.price);
  if(!Number.isSafeInteger(l)||!Number.isSafeInteger(c)||l<=0||l!==c)return fail('PRICE_AUTHORITY_MISMATCH');
  const label='NZ$'+c.toFixed(2);
  const restricted=listing.checkout_available===true&&canonical.checkout_available===true&&
   listing.inventory===1&&canonical.inventory===1&&
   listing.payment_link_id===canonical.payment_link_id&&
   listing.stripe_price_id===canonical.stripe_price_id&&
   typeof listing.stripe_price_id==='string'&&listing.stripe_price_id.startsWith('price_')&&
   typeof canonical.payment_link_id==='string'&&canonical.payment_link_id.startsWith('plink_')&&
   listing.checkout_url===canonical.checkout_url&&safeLink(canonical.checkout_url)&&
   listing.checkout_limit_one_completed_purchase===true&&
   canonical.shipping_country==='NZ'&&Array.isArray(listing.shipping_allowed_countries)&&
   listing.shipping_allowed_countries.length===1&&listing.shipping_allowed_countries[0]==='NZ';
  if(restricted)return {status:'STRIPE_LINK_CONFIGURED',price_label:label,checkout_url:canonical.checkout_url,
    reason:'Stripe NZ checkout; one completed purchase maximum; shipping within NZ only.'};
  return {status:'HELD',price_label:label+' · Checkout held',checkout_url:null,
    reason:'Asking price shown; no verified live checkout for this listing.'};
 }
 return Object.freeze({resolve,safeLink});
});

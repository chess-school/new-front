import type { TFunction } from 'i18next';
import type { SiteOffer } from '@/features/site/siteApi';

/** Текст главной кнопки записи на сайте клуба — по предложению, которое выбрал клуб. */
export const offerCta = (offer: SiteOffer | undefined, t: TFunction): string => {
  switch (offer?.kind) {
    case 'free_trial': return t('offer.cta.freeTrial', 'Book a free trial');
    case 'discount': return t('offer.cta.discount', { percent: offer.discountPercent ?? 50, defaultValue: 'First lesson −{{percent}}%' });
    case 'consultation': return t('offer.cta.consultation', 'Book a consultation');
    default: return t('offer.cta.signUp', 'Sign up');
  }
};

/** Заголовок формы записи. */
export const offerFormTitle = (offer: SiteOffer | undefined, t: TFunction, coachName?: string): string => {
  if (coachName) {
    return offer?.kind === 'free_trial'
      ? t('offer.title.freeTrialCoach', { name: coachName, defaultValue: 'Free trial with {{name}}' })
      : t('offer.title.signUpCoach', { name: coachName, defaultValue: 'Sign up with {{name}}' });
  }
  switch (offer?.kind) {
    case 'free_trial': return t('offer.title.freeTrial', 'Book a free trial lesson');
    case 'discount': return t('offer.title.discount', { percent: offer.discountPercent ?? 50, defaultValue: 'Sign up — first lesson −{{percent}}%' });
    case 'consultation': return t('offer.title.consultation', 'Book a consultation');
    default: return t('offer.title.signUp', 'Sign up for lessons');
  }
};

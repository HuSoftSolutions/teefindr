'use server';

import { cookies } from 'next/headers';

export async function setActiveBusinessAction(formData: FormData) {
  const businessId = formData.get('businessId')?.toString();
  if (!businessId) return;
  const cookieStore = await cookies();
  cookieStore.set('tf_active_business_id', businessId, {
    path: '/',
    sameSite: 'lax',
  });
}


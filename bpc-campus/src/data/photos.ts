/* Official photos from bpc.edu.sa (downscaled). Building signs in the photos
   confirm: 1 = Administration, 2 = Engineering & IT, 3 = Pharmacy & Dentistry. */
import aerial from '@/assets/photos/aerial.jpg'
import aerialSunset from '@/assets/photos/aerial-sunset.jpg'
import b1 from '@/assets/photos/b1.jpg'
import b2 from '@/assets/photos/b2.jpg'
import b3 from '@/assets/photos/b3.jpg'
import b6 from '@/assets/photos/b6.jpg'

export const PHOTO_CREDIT = 'صورة رسمية — bpc.edu.sa'
export const CAMPUS_PHOTOS = { aerial, aerialSunset }
/** building id → official photo (only where an official photo of that building exists) */
export const BUILDING_PHOTOS: Record<string, string> = { b1, b2, b3, b6 }

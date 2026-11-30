import type { CityDistrictId } from '../../../lib/lifeCityEngine';
import type { IslandLandmarkId } from './islandProceduralAssets';

import cityTownMapImg from '../../../assets/images/life_city_town_map_1795925991544.jpg';
import farmBarnHeroImg from '../../../assets/images/farm_cottage_barn_hero_1795935576764.jpg';
import marketOrdersBannerImg from '../../../assets/images/farm_market_orders_banner_1795935576774.jpg';
import cafeBakeryImg from '../../../assets/images/city_cafe_bakery_1796022332661.jpg';
import lifestyleVillaImg from '../../../assets/images/city_lifestyle_villa_1795925992692.jpg';
import bankOfficeImg from '../../../assets/images/city_bank_office_1796022331628.jpg';
import templeGardenImg from '../../../assets/images/city_temple_garden_1796022332135.jpg';
import librarySanctuaryImg from '../../../assets/images/world_word_library_sanctuary_1795935056175.jpg';
import hospitalClinicImg from '../../../assets/images/feature_smart_student_health_clinic_1793951856130.jpg';
import campusHeroImg from '../../../assets/images/hero_smart_education_campus_1793951854672.jpg';
import arcadeHeroImg from '../../../assets/images/edu_arcade_hero_1795925992529.jpg';

export const ILLUSTRATED_TOWN_MAP_URL = cityTownMapImg;

export const LANDMARK_BANNER_IMAGES: Record<
  IslandLandmarkId | Exclude<CityDistrictId, 'overview'>,
  string
> = {
  gardens: farmBarnHeroImg,
  market: marketOrdersBannerImg,
  shops: cafeBakeryImg,
  lifestyle: lifestyleVillaImg,
  bank: bankOfficeImg,
  company: bankOfficeImg,
  job_board: campusHeroImg,
  city_hall: campusHeroImg,
  temple: templeGardenImg,
  community: templeGardenImg,
  library: librarySanctuaryImg,
  hospital: hospitalClinicImg,
  police: cityTownMapImg,
  school: campusHeroImg,
  arcade: arcadeHeroImg,
};

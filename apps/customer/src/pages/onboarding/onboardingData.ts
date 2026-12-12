import { ingredientImageFor } from '../../utils/ingredientImages'
import { recipeImageForName } from '../../utils/recipePresentation'

const RED_LENTILS_IMAGE = ingredientImageFor('Red Lentils') ?? ''
const DHAL_CURRY_IMAGE = recipeImageForName('Dhal Curry') ?? ''
const COCONUT_ROTI_IMAGE = recipeImageForName('Coconut Roti') ?? ''

export interface OnboardingStepData {
  id: string
  title: string
  description: string
  image: string
  imageAlt: string
  actionLabel: 'Next' | 'Get Started'
  canSkip: boolean
}

export const onboardingSteps: OnboardingStepData[] = [
  {
    id: 'identify-ingredients',
    title: 'Identify Ingredients',
    description:
      'Snap or upload a photo of your ingredients, then pick what you have from our ingredient list.',
    image: RED_LENTILS_IMAGE,
    imageAlt: 'Red lentils ready to be identified with a camera',
    actionLabel: 'Next',
    canSkip: true,
  },
  {
    id: 'recipe-recommendations',
    title: 'Get Recipe Recommendations',
    description:
      'Discover Sri Lankan recipes that match the ingredients you already have.',
    image: DHAL_CURRY_IMAGE,
    imageAlt: 'A bowl of Sri Lankan dhal curry',
    actionLabel: 'Next',
    canSkip: true,
  },
  {
    id: 'cook-for-your-needs',
    title: 'Cook for Your Needs',
    description:
      'Enter ingredient quantities and choose your serving size to find recipes for your needs.',
    image: COCONUT_ROTI_IMAGE,
    imageAlt: 'Coconut roti served with curry',
    actionLabel: 'Get Started',
    canSkip: false,
  },
]

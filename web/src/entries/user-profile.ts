import { ComponentRegistry } from '@inductiveautomation/perspective-client'
import { UserProfileComponent, UserProfileMeta } from '@/components/user-profile/UserProfile'

export { UserProfileComponent, UserProfileMeta }
ComponentRegistry.register(new UserProfileMeta())

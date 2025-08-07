import { z } from 'zod';

// Request types
export const memberQueryRequestSchema = z.object({
  identifier_type: z.enum(['phone_number', 'member_id']),
  identifier: z.string().min(1)
});

export type MemberQueryRequest = z.infer<typeof memberQueryRequestSchema>;

// Response types
export interface LocalizedName {
  default: string;
  tc: string;
  sc: string;
  en: string;
}

export interface ExtraInformation {
  title: LocalizedName;
  value: string;
}

export interface CouponOffer {
  offer_type: number;
  discount_percentage: number | null;
  discount_amount: number | null;
  product_code_list: string[] | null;
}

export interface CouponCondition {
  condition_type: number;
  quantity: number;
  total_price: number | null;
  product_code_list: string[];
  min_party_size: number;
  has_max_party_size: boolean;
  max_party_size: number;
}

export interface Coupon {
  coupon_id: string;
  name: LocalizedName;
  offer_list: CouponOffer[];
  condition_list: CouponCondition[];
  is_dine_in_supported: boolean;
  is_pick_up_supported: boolean;
  is_delivery_supported: boolean;
  is_verification_code_supported: boolean;
  is_referring_store_defined_discount: boolean;
  discount_code: string;
  has_end_time: boolean;
  end_time: number;
  override_end_time: boolean;
}

export interface MemberPlan {
  name: LocalizedName;
  discount_off: number | null;
  non_discountable_product_code_list: string[];
  code: string;
}

export interface MemberOffer {
  offer_type: number;
  discount_percentage: number | null;
  discount_amount: number | null;
  product_code_list: string[] | null;
}

export interface Member {
  phone_number: string;
  member_id: string;
  accumulated_points: number;
  point_balance: number;
  credit: number;
  first_name: string;
  last_name: string;
  remarks: string;
  date_of_birth: string;
  gender: 'M' | 'F' | 'U';
  extra_information: ExtraInformation[];
  coupon_list: Coupon[];
  member_plan: MemberPlan | null;
  offer_list: MemberOffer[];
}

export interface MemberQueryMetadata {
  name_of_point: string;
  name_of_accumulated_point: string;
  name_of_credit: string;
}

export interface MemberQueryResponse {
  member: Member;
  metadata: MemberQueryMetadata;
  message_code: number;
  message: string;
  error_message: string;
}

export interface MemberQueryErrorResponse {
  message_code: number;
  message: string;
  error_message: string;
}

// Type guards
export const isMemberQueryRequest = (obj: any): obj is MemberQueryRequest => {
  return memberQueryRequestSchema.safeParse(obj).success;
};
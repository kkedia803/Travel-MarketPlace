
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "audit_log": {
                  Row: {
                    "action": string,"actor_id": string | null,"created_at": string,"detail": Json | null,"entity": string,"entity_id": string | null,"id": number
                  }
                  ComputedFields: never
                  Insert: {
                    "action": string,"actor_id"?: string | null,"created_at"?: string,"detail"?: Json | null,"entity": string,"entity_id"?: string | null,"id"?: never
                  }
                  Update: {
                    "action"?: string,"actor_id"?: string | null,"created_at"?: string,"detail"?: Json | null,"entity"?: string,"entity_id"?: string | null,"id"?: never
                  }
                  Relationships: [
                    
                  ]
                },"booking_events": {
                  Row: {
                    "actor_id": string | null,"booking_id": string,"created_at": string,"from_status": Database["public"]['Enums']["booking_status"] | null,"id": number,"note": string | null,"to_status": Database["public"]['Enums']["booking_status"]
                  }
                  ComputedFields: never
                  Insert: {
                    "actor_id"?: string | null,"booking_id": string,"created_at"?: string,"from_status"?: Database["public"]['Enums']["booking_status"] | null,"id"?: never,"note"?: string | null,"to_status": Database["public"]['Enums']["booking_status"]
                  }
                  Update: {
                    "actor_id"?: string | null,"booking_id"?: string,"created_at"?: string,"from_status"?: Database["public"]['Enums']["booking_status"] | null,"id"?: never,"note"?: string | null,"to_status"?: Database["public"]['Enums']["booking_status"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "booking_events_booking_id_fkey"
      columns: ["booking_id"]
isOneToOne: false
      referencedRelation: "bookings"
      referencedColumns: ["id"]
    }
                  ]
                },"booking_travellers": {
                  Row: {
                    "age": number,"booking_id": string,"consent_at": string,"emergency_name": string,"emergency_phone": string,"full_name": string,"id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "age": number,"booking_id": string,"consent_at"?: string,"emergency_name": string,"emergency_phone": string,"full_name": string,"id"?: string
                  }
                  Update: {
                    "age"?: number,"booking_id"?: string,"consent_at"?: string,"emergency_name"?: string,"emergency_phone"?: string,"full_name"?: string,"id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "booking_travellers_booking_id_fkey"
      columns: ["booking_id"]
isOneToOne: false
      referencedRelation: "bookings"
      referencedColumns: ["id"]
    }
                  ]
                },"bookings": {
                  Row: {
                    "contact_phone": string,"created_at": string,"decline_reason": string | null,"departure_id": string,"discount_percent": number,"expires_at": string,"id": string,"idempotency_key": string,"request_no": string,"room_extra": number,"room_name": string | null,"seats": number,"status": Database["public"]['Enums']["booking_status"],"total": number,"traveller_id": string,"trip_id": string,"unit_price": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "contact_phone": string,"created_at"?: string,"decline_reason"?: string | null,"departure_id": string,"discount_percent": number,"expires_at": string,"id"?: string,"idempotency_key": string,"request_no"?: string,"room_extra"?: number,"room_name"?: string | null,"seats": number,"status"?: Database["public"]['Enums']["booking_status"],"total": number,"traveller_id": string,"trip_id": string,"unit_price": number,"updated_at"?: string
                  }
                  Update: {
                    "contact_phone"?: string,"created_at"?: string,"decline_reason"?: string | null,"departure_id"?: string,"discount_percent"?: number,"expires_at"?: string,"id"?: string,"idempotency_key"?: string,"request_no"?: string,"room_extra"?: number,"room_name"?: string | null,"seats"?: number,"status"?: Database["public"]['Enums']["booking_status"],"total"?: number,"traveller_id"?: string,"trip_id"?: string,"unit_price"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "bookings_departure_id_fkey"
      columns: ["departure_id"]
isOneToOne: false
      referencedRelation: "departures"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "bookings_traveller_id_fkey"
      columns: ["traveller_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "bookings_trip_id_fkey"
      columns: ["trip_id"]
isOneToOne: false
      referencedRelation: "trips"
      referencedColumns: ["id"]
    }
                  ]
                },"cities": {
                  Row: {
                    "id": number,"name": string,"slug": string
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: never,"name": string,"slug": string
                  }
                  Update: {
                    "id"?: never,"name"?: string,"slug"?: string
                  }
                  Relationships: [
                    
                  ]
                },"contact_messages": {
                  Row: {
                    "created_at": string,"email": string,"id": string,"message": string,"name": string,"subject": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"email": string,"id"?: string,"message": string,"name": string,"subject": string
                  }
                  Update: {
                    "created_at"?: string,"email"?: string,"id"?: string,"message"?: string,"name"?: string,"subject"?: string
                  }
                  Relationships: [
                    
                  ]
                },"departures": {
                  Row: {
                    "capacity": number,"city_id": number,"created_at": string,"discount_percent": number,"id": string,"pickup_point": string,"price": number,"seats_taken": number,"start_date": string,"status": Database["public"]['Enums']["departure_status"],"trip_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "capacity": number,"city_id": number,"created_at"?: string,"discount_percent"?: number,"id"?: string,"pickup_point": string,"price": number,"seats_taken"?: number,"start_date": string,"status"?: Database["public"]['Enums']["departure_status"],"trip_id": string
                  }
                  Update: {
                    "capacity"?: number,"city_id"?: number,"created_at"?: string,"discount_percent"?: number,"id"?: string,"pickup_point"?: string,"price"?: number,"seats_taken"?: number,"start_date"?: string,"status"?: Database["public"]['Enums']["departure_status"],"trip_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "departures_city_id_fkey"
      columns: ["city_id"]
isOneToOne: false
      referencedRelation: "cities"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "departures_trip_id_fkey"
      columns: ["trip_id"]
isOneToOne: false
      referencedRelation: "trips"
      referencedColumns: ["id"]
    }
                  ]
                },"destinations": {
                  Row: {
                    "country": string,"id": number,"name": string,"region": string | null,"slug": string
                  }
                  ComputedFields: never
                  Insert: {
                    "country"?: string,"id"?: never,"name": string,"region"?: string | null,"slug": string
                  }
                  Update: {
                    "country"?: string,"id"?: never,"name"?: string,"region"?: string | null,"slug"?: string
                  }
                  Relationships: [
                    
                  ]
                },"operators": {
                  Row: {
                    "about": string | null,"created_at": string,"id": string,"logo_url": string | null,"name": string,"owner_id": string,"slug": string,"status": Database["public"]['Enums']["verification_status"],"status_reason": string | null,"support_email": string,"support_phone": string,"terms_accepted_at": string,"terms_version": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "about"?: string | null,"created_at"?: string,"id"?: string,"logo_url"?: string | null,"name": string,"owner_id": string,"slug": string,"status"?: Database["public"]['Enums']["verification_status"],"status_reason"?: string | null,"support_email": string,"support_phone": string,"terms_accepted_at"?: string,"terms_version": string,"updated_at"?: string
                  }
                  Update: {
                    "about"?: string | null,"created_at"?: string,"id"?: string,"logo_url"?: string | null,"name"?: string,"owner_id"?: string,"slug"?: string,"status"?: Database["public"]['Enums']["verification_status"],"status_reason"?: string | null,"support_email"?: string,"support_phone"?: string,"terms_accepted_at"?: string,"terms_version"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "operators_owner_id_fkey"
      columns: ["owner_id"]
isOneToOne: true
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "created_at": string,"full_name": string | null,"id": string,"phone": string | null,"role": Database["public"]['Enums']["user_role"],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"full_name"?: string | null,"id": string,"phone"?: string | null,"role"?: Database["public"]['Enums']["user_role"],"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"full_name"?: string | null,"id"?: string,"phone"?: string | null,"role"?: Database["public"]['Enums']["user_role"],"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"rate_limits": {
                  Row: {
                    "hits": number,"key": string,"window_start": string
                  }
                  ComputedFields: never
                  Insert: {
                    "hits"?: number,"key": string,"window_start": string
                  }
                  Update: {
                    "hits"?: number,"key"?: string,"window_start"?: string
                  }
                  Relationships: [
                    
                  ]
                },"reviews": {
                  Row: {
                    "author_name": string,"body": string,"booking_id": string,"created_at": string,"hidden": boolean,"id": string,"rating": number,"trip_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "author_name": string,"body": string,"booking_id": string,"created_at"?: string,"hidden"?: boolean,"id"?: string,"rating": number,"trip_id": string
                  }
                  Update: {
                    "author_name"?: string,"body"?: string,"booking_id"?: string,"created_at"?: string,"hidden"?: boolean,"id"?: string,"rating"?: number,"trip_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "reviews_booking_id_fkey"
      columns: ["booking_id"]
isOneToOne: true
      referencedRelation: "bookings"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reviews_trip_id_fkey"
      columns: ["trip_id"]
isOneToOne: false
      referencedRelation: "trips"
      referencedColumns: ["id"]
    }
                  ]
                },"room_options": {
                  Row: {
                    "extra_price": number,"id": string,"name": string,"trip_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "extra_price"?: number,"id"?: string,"name": string,"trip_id": string
                  }
                  Update: {
                    "extra_price"?: number,"id"?: string,"name"?: string,"trip_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "room_options_trip_id_fkey"
      columns: ["trip_id"]
isOneToOne: false
      referencedRelation: "trips"
      referencedColumns: ["id"]
    }
                  ]
                },"trip_days": {
                  Row: {
                    "day_number": number,"description": string | null,"title": string,"trip_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "day_number": number,"description"?: string | null,"title": string,"trip_id": string
                  }
                  Update: {
                    "day_number"?: number,"description"?: string | null,"title"?: string,"trip_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "trip_days_trip_id_fkey"
      columns: ["trip_id"]
isOneToOne: false
      referencedRelation: "trips"
      referencedColumns: ["id"]
    }
                  ]
                },"trip_images": {
                  Row: {
                    "alt": string,"id": string,"position": number,"trip_id": string,"url": string
                  }
                  ComputedFields: never
                  Insert: {
                    "alt"?: string,"id"?: string,"position"?: number,"trip_id": string,"url": string
                  }
                  Update: {
                    "alt"?: string,"id"?: string,"position"?: number,"trip_id"?: string,"url"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "trip_images_trip_id_fkey"
      columns: ["trip_id"]
isOneToOne: false
      referencedRelation: "trips"
      referencedColumns: ["id"]
    }
                  ]
                },"trip_inclusions": {
                  Row: {
                    "detail": string | null,"included": boolean,"kind": string,"trip_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "detail"?: string | null,"included"?: boolean,"kind": string,"trip_id": string
                  }
                  Update: {
                    "detail"?: string | null,"included"?: boolean,"kind"?: string,"trip_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "trip_inclusions_trip_id_fkey"
      columns: ["trip_id"]
isOneToOne: false
      referencedRelation: "trips"
      referencedColumns: ["id"]
    }
                  ]
                },"trip_private": {
                  Row: {
                    "pending_revision": Json | null,"review_note": string | null,"revision_id": string | null,"trip_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "pending_revision"?: Json | null,"review_note"?: string | null,"revision_id"?: string | null,"trip_id": string
                  }
                  Update: {
                    "pending_revision"?: Json | null,"review_note"?: string | null,"revision_id"?: string | null,"trip_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "trip_private_trip_id_fkey"
      columns: ["trip_id"]
isOneToOne: true
      referencedRelation: "trips"
      referencedColumns: ["id"]
    }
                  ]
                },"trips": {
                  Row: {
                    "cancellation_policy": string,"category": string,"created_at": string,"description": string,"destination_id": number,"duration_days": number,"duration_nights": number,"effort": string,"group_size_max": number | null,"id": string,"operator_id": string,"published_at": string | null,"slug": string,"status": Database["public"]['Enums']["trip_status"],"title": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "cancellation_policy": string,"category": string,"created_at"?: string,"description": string,"destination_id": number,"duration_days": number,"duration_nights": number,"effort"?: string,"group_size_max"?: number | null,"id"?: string,"operator_id": string,"published_at"?: string | null,"slug": string,"status"?: Database["public"]['Enums']["trip_status"],"title": string,"updated_at"?: string
                  }
                  Update: {
                    "cancellation_policy"?: string,"category"?: string,"created_at"?: string,"description"?: string,"destination_id"?: number,"duration_days"?: number,"duration_nights"?: number,"effort"?: string,"group_size_max"?: number | null,"id"?: string,"operator_id"?: string,"published_at"?: string | null,"slug"?: string,"status"?: Database["public"]['Enums']["trip_status"],"title"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "trips_destination_id_fkey"
      columns: ["destination_id"]
isOneToOne: false
      referencedRelation: "destinations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "trips_operator_id_fkey"
      columns: ["operator_id"]
isOneToOne: false
      referencedRelation: "operators"
      referencedColumns: ["id"]
    }
                  ]
                },"wishlists": {
                  Row: {
                    "created_at": string,"traveller_id": string,"trip_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"traveller_id"?: string,"trip_id": string
                  }
                  Update: {
                    "created_at"?: string,"traveller_id"?: string,"trip_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "wishlists_traveller_id_fkey"
      columns: ["traveller_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "wishlists_trip_id_fkey"
      columns: ["trip_id"]
isOneToOne: false
      referencedRelation: "trips"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "add_review":
{ Args: { "p_body": string,"p_booking": string,"p_rating": number }; Returns: string
                           },
"apply_operator":
{ Args: { "p_about": string,"p_email": string,"p_name": string,"p_phone": string,"p_slug": string,"p_terms_version": string }; Returns: string
                           },
"can_edit_trip":
{ Args: { "p_trip": string }; Returns: boolean
                           },
"can_see_booking":
{ Args: { "p_booking": string }; Returns: boolean
                           },
"can_see_trip":
{ Args: { "p_trip": string }; Returns: boolean
                           },
"cancel_booking":
{ Args: { "p_booking": string,"p_note"?: string }; Returns: undefined
                           },
"check_rate_limit":
{ Args: { "p_key": string,"p_limit": number,"p_window_seconds": number }; Returns: boolean
                           },
"create_booking":
{ Args: { "p_departure": string,"p_expected_date": string,"p_expected_total": number,"p_key": string,"p_phone": string,"p_room": string,"p_seats": number,"p_travellers": Json }; Returns: string
                           },
"decline_open_requests":
{ Args: { "p_reason": string,"p_trip": string }; Returns: undefined
                           },
"has_booking_on":
{ Args: { "p_trip": string }; Returns: boolean
                           },
"is_admin":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"log_action":
{ Args: { "p_action": string,"p_detail"?: Json,"p_entity": string,"p_id": string }; Returns: undefined
                           },
"my_operator":
{ Args: Record<PropertyKey, never>; Returns: {
              "about": string | null,
"created_at": string,
"id": string,
"logo_url": string | null,
"name": string,
"owner_id": string,
"slug": string,
"status": Database["public"]['Enums']["verification_status"],
"status_reason": string | null,
"support_email": string,
"support_phone": string,
"terms_accepted_at": string,
"terms_version": string,
"updated_at": string
            }[]
                          SetofOptions: {
        from: "*"
        to: "operators"
        isOneToOne: false
        isSetofReturn: true
      } },
"my_operator_id":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"owns_trip":
{ Args: { "p_trip": string }; Returns: boolean
                           },
"pending_operators":
{ Args: Record<PropertyKey, never>; Returns: {
              "about": string | null,
"created_at": string,
"id": string,
"logo_url": string | null,
"name": string,
"owner_id": string,
"slug": string,
"status": Database["public"]['Enums']["verification_status"],
"status_reason": string | null,
"support_email": string,
"support_phone": string,
"terms_accepted_at": string,
"terms_version": string,
"updated_at": string
            }[]
                          SetofOptions: {
        from: "*"
        to: "operators"
        isOneToOne: false
        isSetofReturn: true
      } },
"propose_revision":
{ Args: { "p_changes": Json,"p_trip": string }; Returns: undefined
                           },
"require_user":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"respond_booking":
{ Args: { "p_accept": boolean,"p_booking": string,"p_reason"?: string }; Returns: Database["public"]['Enums']["booking_status"]
                           },
"review_revision":
{ Args: { "p_approve": boolean,"p_note"?: string,"p_revision": string,"p_trip": string }; Returns: undefined
                           },
"review_trip":
{ Args: { "p_approve": boolean,"p_note"?: string,"p_trip": string }; Returns: undefined
                           },
"run_booking_jobs":
{ Args: Record<PropertyKey, never>; Returns: {
              "completed": number,"expired": number
            }[]
                           },
"save_trip_content":
{ Args: { "p_content": Json,"p_trip": string }; Returns: undefined
                           },
"search_trips":
{ Args: { "p_category"?: string,"p_city"?: string,"p_destination"?: string,"p_from"?: string,"p_limit"?: number,"p_max_price"?: number,"p_offset"?: number,"p_sort"?: string,"p_to"?: string }; Returns: {
              "category": string,"city": string,"date_count": number,"departure_id": string,"destination": string,"discount_percent": number,"duration_days": number,"duration_nights": number,"effort": string,"final_price": number,"image_url": string,"inclusions": (string)[],"operator_name": string,"operator_slug": string,"price": number,"slug": string,"start_date": string,"title": string,"total_count": number,"trip_id": string
            }[]
                           },
"set_operator_status":
{ Args: { "p_operator": string,"p_reason"?: string,"p_status": Database["public"]['Enums']["verification_status"] }; Returns: undefined
                           },
"set_review_hidden":
{ Args: { "p_hidden": boolean,"p_review": string }; Returns: undefined
                           },
"set_trip_note":
{ Args: { "p_note": string,"p_trip": string }; Returns: undefined
                           },
"set_trip_paused":
{ Args: { "p_paused": boolean,"p_trip": string }; Returns: undefined
                           },
"submit_trip":
{ Args: { "p_trip": string }; Returns: undefined
                           },
"suspend_trip":
{ Args: { "p_reason": string,"p_trip": string }; Returns: undefined
                           },
"trip_is_public":
{ Args: { "p_trip": string }; Returns: boolean
                           },
"unsuspend_trip":
{ Args: { "p_trip": string }; Returns: undefined
                           }
          }
          Enums: {
            "booking_status": "requested"|"accepted"|"declined"|"expired"|"cancelled"|"completed","departure_status": "open"|"closed"|"cancelled","trip_status": "draft"|"pending_review"|"approved"|"rejected"|"paused"|"suspended","user_role": "traveller"|"operator"|"admin","verification_status": "pending"|"verified"|"rejected"|"suspended"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Insert: infer I
    }
    ? I
    : never
  : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Update: infer U
    }
    ? U
    : never
  : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            "booking_status": ["requested", "accepted", "declined", "expired", "cancelled", "completed"],"departure_status": ["open", "closed", "cancelled"],"trip_status": ["draft", "pending_review", "approved", "rejected", "paused", "suspended"],"user_role": ["traveller", "operator", "admin"],"verification_status": ["pending", "verified", "rejected", "suspended"]
          }
        }
} as const

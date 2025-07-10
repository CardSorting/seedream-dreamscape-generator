import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.7.1'
import Replicate from "https://esm.sh/replicate@0.25.2"

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      { global: { headers: { Authorization: req.headers.get('Authorization')! } } }
    )

    // Get the current user
    const { data: { user }, error: authError } = await supabaseClient.auth.getUser()
    if (authError || !user) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }), 
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 401 }
      )
    }

    const REPLICATE_API_KEY = Deno.env.get('REPLICATE_API_KEY')
    if (!REPLICATE_API_KEY) {
      throw new Error('REPLICATE_API_KEY is not set')
    }

    const replicate = new Replicate({
      auth: REPLICATE_API_KEY,
    })

    const body = await req.json()
    const { prompt, seed, aspect_ratio, size, width, height, guidance_scale } = body

    if (!prompt) {
      return new Response(
        JSON.stringify({ error: "Prompt is required" }), 
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 400 }
      )
    }

    // Create initial database record
    const { data: generation, error: dbError } = await supabaseClient
      .from('image_generations')
      .insert({
        user_id: user.id,
        prompt,
        seed,
        aspect_ratio: aspect_ratio || '16:9',
        size: size || 'regular',
        width,
        height,
        guidance_scale: guidance_scale || 2.5,
        status: 'generating'
      })
      .select()
      .single()

    if (dbError) {
      console.error('Database error:', dbError)
      return new Response(
        JSON.stringify({ error: 'Failed to save generation request' }), 
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 500 }
      )
    }

    console.log("Generating image with Seedream-3 model...")
    
    // Prepare input for Seedream model
    const input: any = {
      prompt,
      guidance_scale: guidance_scale || 2.5,
    }

    if (seed) input.seed = seed
    if (aspect_ratio) input.aspect_ratio = aspect_ratio
    if (size) input.size = size
    if (width) input.width = width
    if (height) input.height = height

    try {
      const output = await replicate.run(
        "bytedance/seedream-3",
        { input }
      )

      const imageUrl = Array.isArray(output) ? output[0] : output

      // Update database record with success
      await supabaseClient
        .from('image_generations')
        .update({
          image_url: imageUrl,
          status: 'completed'
        })
        .eq('id', generation.id)

      console.log("Image generated successfully:", imageUrl)
      
      return new Response(
        JSON.stringify({ 
          id: generation.id,
          image_url: imageUrl,
          status: 'completed'
        }), 
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )

    } catch (replicateError) {
      console.error("Replicate error:", replicateError)
      
      // Update database record with error
      await supabaseClient
        .from('image_generations')
        .update({
          status: 'failed',
          error_message: replicateError.message
        })
        .eq('id', generation.id)

      return new Response(
        JSON.stringify({ 
          id: generation.id,
          error: 'Image generation failed',
          status: 'failed'
        }), 
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 500 }
      )
    }

  } catch (error) {
    console.error("Edge function error:", error)
    return new Response(
      JSON.stringify({ error: error.message }), 
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 500 }
    )
  }
})
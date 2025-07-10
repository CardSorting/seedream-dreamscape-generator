import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Badge } from "@/components/ui/badge";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { 
  Sparkles, 
  Settings, 
  Download, 
  Shuffle, 
  ChevronDown,
  ImageIcon,
  Wand2,
  Copy,
  RefreshCw
} from "lucide-react";

interface GenerationParams {
  prompt: string;
  seed?: number;
  aspect_ratio: string;
  size: string;
  width?: number;
  height?: number;
  guidance_scale: number;
}

export function ImageGenerator() {
  const { toast } = useToast();
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedImage, setGeneratedImage] = useState<string | null>(null);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [params, setParams] = useState<GenerationParams>({
    prompt: "",
    aspect_ratio: "16:9",
    size: "regular",
    guidance_scale: 2.5,
  });

  const aspectRatios = [
    { value: "1:1", label: "Square (1:1)" },
    { value: "16:9", label: "Landscape (16:9)" },
    { value: "9:16", label: "Portrait (9:16)" },
    { value: "4:3", label: "Classic (4:3)" },
    { value: "3:2", label: "Photo (3:2)" },
    { value: "custom", label: "Custom Size" },
  ];

  const sizes = [
    { value: "small", label: "Small (512px shortest)" },
    { value: "regular", label: "Regular (1MP)" },
    { value: "big", label: "Big (2048px longest)" },
  ];

  const generateRandomSeed = () => {
    const seed = Math.floor(Math.random() * 1000000);
    setParams(prev => ({ ...prev, seed }));
  };

  const handleGenerate = async () => {
    if (!params.prompt.trim()) {
      toast({
        title: "Prompt required",
        description: "Please enter a prompt to generate an image.",
        variant: "destructive",
      });
      return;
    }

    setIsGenerating(true);
    
    try {
      const { data, error } = await supabase.functions.invoke('generate-image', {
        body: {
          prompt: params.prompt,
          seed: params.seed,
          aspect_ratio: params.aspect_ratio,
          size: params.size,
          width: params.width,
          height: params.height,
          guidance_scale: params.guidance_scale,
        }
      });

      if (error) {
        throw error;
      }

      if (data.error) {
        throw new Error(data.error);
      }

      setGeneratedImage(data.image_url);
      
      toast({
        title: "Image generated!",
        description: "Your AI image has been successfully created.",
      });
    } catch (error) {
      console.error('Generation error:', error);
      toast({
        title: "Generation failed",
        description: error.message || "There was an error generating your image. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const copyPrompt = () => {
    navigator.clipboard.writeText(params.prompt);
    toast({
      title: "Copied!",
      description: "Prompt copied to clipboard.",
    });
  };

  const downloadImage = () => {
    if (generatedImage) {
      const link = document.createElement('a');
      link.href = generatedImage;
      link.download = 'seedream-generated-image.jpg';
      link.click();
      
      toast({
        title: "Download started",
        description: "Your image is being downloaded.",
      });
    }
  };

  return (
    <div className="min-h-screen bg-gradient-secondary p-4">
      <div className="container mx-auto max-w-6xl">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl md:text-6xl font-bold bg-gradient-primary bg-clip-text text-transparent mb-4">
            Seedream 3.0
          </h1>
          <p className="text-muted-foreground text-lg">
            AI-powered image generation with native 2K resolution
          </p>
          <Badge variant="secondary" className="mt-2">
            <Sparkles className="w-4 h-4 mr-1" />
            bytedance/seedream-3
          </Badge>
        </div>

        <div className="grid lg:grid-cols-2 gap-8">
          {/* Input Panel */}
          <Card className="bg-card/50 backdrop-blur-sm border-border/50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Wand2 className="w-5 h-5 text-primary" />
                Generate Image
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Prompt Input */}
              <div className="space-y-2">
                <Label htmlFor="prompt">Prompt</Label>
                <div className="relative">
                  <Textarea
                    id="prompt"
                    placeholder="A cinematic, photorealistic medium shot capturing the nostalgic warmth of a mid-2000s indie film..."
                    value={params.prompt}
                    onChange={(e) => setParams(prev => ({ ...prev, prompt: e.target.value }))}
                    className="min-h-[100px] pr-10"
                  />
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={copyPrompt}
                    className="absolute top-2 right-2"
                    disabled={!params.prompt}
                  >
                    <Copy className="w-4 h-4" />
                  </Button>
                </div>
              </div>

              {/* Quick Settings */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Aspect Ratio</Label>
                  <Select
                    value={params.aspect_ratio}
                    onValueChange={(value) => setParams(prev => ({ ...prev, aspect_ratio: value }))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {aspectRatios.map((ratio) => (
                        <SelectItem key={ratio.value} value={ratio.value}>
                          {ratio.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Image Size</Label>
                  <Select
                    value={params.size}
                    onValueChange={(value) => setParams(prev => ({ ...prev, size: value as any }))}
                    disabled={params.aspect_ratio === "custom"}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {sizes.map((size) => (
                        <SelectItem key={size.value} value={size.value}>
                          {size.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Custom Dimensions */}
              {params.aspect_ratio === "custom" && (
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="width">Width (px)</Label>
                    <Input
                      id="width"
                      type="number"
                      value={params.width || ""}
                      onChange={(e) => setParams(prev => ({ 
                        ...prev, 
                        width: e.target.value ? parseInt(e.target.value) : undefined 
                      }))}
                      placeholder="1024"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="height">Height (px)</Label>
                    <Input
                      id="height"
                      type="number"
                      value={params.height || ""}
                      onChange={(e) => setParams(prev => ({ 
                        ...prev, 
                        height: e.target.value ? parseInt(e.target.value) : undefined 
                      }))}
                      placeholder="1024"
                    />
                  </div>
                </div>
              )}

              {/* Advanced Settings */}
              <Collapsible open={showAdvanced} onOpenChange={setShowAdvanced}>
                <CollapsibleTrigger asChild>
                  <Button variant="ghost" className="w-full justify-between">
                    <span className="flex items-center gap-2">
                      <Settings className="w-4 h-4" />
                      Advanced Settings
                    </span>
                    <ChevronDown className={`w-4 h-4 transition-transform ${showAdvanced ? 'rotate-180' : ''}`} />
                  </Button>
                </CollapsibleTrigger>
                <CollapsibleContent className="space-y-4">
                  <Separator />
                  
                  {/* Seed */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <Label>Seed (Optional)</Label>
                      <Button size="sm" variant="outline" onClick={generateRandomSeed}>
                        <Shuffle className="w-4 h-4 mr-1" />
                        Random
                      </Button>
                    </div>
                    <Input
                      type="number"
                      value={params.seed || ""}
                      onChange={(e) => setParams(prev => ({ 
                        ...prev, 
                        seed: e.target.value ? parseInt(e.target.value) : undefined 
                      }))}
                      placeholder="Random seed for reproducible results"
                    />
                  </div>

                  {/* Guidance Scale */}
                  <div className="space-y-2">
                    <Label>Guidance Scale: {params.guidance_scale}</Label>
                    <Slider
                      value={[params.guidance_scale]}
                      onValueChange={([value]) => setParams(prev => ({ ...prev, guidance_scale: value }))}
                      min={1}
                      max={10}
                      step={0.1}
                      className="w-full"
                    />
                    <p className="text-xs text-muted-foreground">
                      Higher values make the AI follow your prompt more literally
                    </p>
                  </div>
                </CollapsibleContent>
              </Collapsible>

              {/* Generate Button */}
              <Button 
                onClick={handleGenerate}
                disabled={isGenerating || !params.prompt.trim()}
                className="w-full bg-gradient-primary hover:opacity-90 transition-all shadow-glow-primary"
                size="lg"
              >
                {isGenerating ? (
                  <>
                    <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                    Generating...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 mr-2" />
                    Generate Image
                  </>
                )}
              </Button>
            </CardContent>
          </Card>

          {/* Output Panel */}
          <Card className="bg-card/50 backdrop-blur-sm border-border/50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ImageIcon className="w-5 h-5 text-primary" />
                Generated Image
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="aspect-square bg-muted rounded-lg flex items-center justify-center min-h-[400px] relative overflow-hidden">
                {generatedImage ? (
                  <>
                    <img 
                      src={generatedImage} 
                      alt="Generated by Seedream 3.0"
                      className="w-full h-full object-cover rounded-lg"
                    />
                    <div className="absolute top-4 right-4 flex gap-2">
                      <Button size="sm" variant="secondary" onClick={downloadImage}>
                        <Download className="w-4 h-4" />
                      </Button>
                    </div>
                  </>
                ) : (
                  <div className="text-center text-muted-foreground">
                    <ImageIcon className="w-16 h-16 mx-auto mb-4 opacity-50" />
                    <p>Your generated image will appear here</p>
                    <p className="text-sm mt-2">
                      {isGenerating ? "Creating your masterpiece..." : "Enter a prompt and click generate"}
                    </p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Features Footer */}
        <div className="mt-12 text-center">
          <h3 className="text-xl font-semibold mb-4">Seedream 3.0 Features</h3>
          <div className="grid md:grid-cols-3 gap-4 max-w-4xl mx-auto">
            <Card className="bg-card/30 border-border/50">
              <CardContent className="p-4 text-center">
                <div className="w-12 h-12 bg-gradient-primary rounded-full flex items-center justify-center mx-auto mb-3">
                  <Sparkles className="w-6 h-6 text-primary-foreground" />
                </div>
                <h4 className="font-semibold mb-2">Native 2K Resolution</h4>
                <p className="text-sm text-muted-foreground">
                  Generate images in native 2K resolution with various aspect ratios
                </p>
              </CardContent>
            </Card>
            
            <Card className="bg-card/30 border-border/50">
              <CardContent className="p-4 text-center">
                <div className="w-12 h-12 bg-gradient-primary rounded-full flex items-center justify-center mx-auto mb-3">
                  <Wand2 className="w-6 h-6 text-primary-foreground" />
                </div>
                <h4 className="font-semibold mb-2">Exceptional Text Layout</h4>
                <p className="text-sm text-muted-foreground">
                  Perfect text generation in Chinese and English with stunning layouts
                </p>
              </CardContent>
            </Card>
            
            <Card className="bg-card/30 border-border/50">
              <CardContent className="p-4 text-center">
                <div className="w-12 h-12 bg-gradient-primary rounded-full flex items-center justify-center mx-auto mb-3">
                  <RefreshCw className="w-6 h-6 text-primary-foreground" />
                </div>
                <h4 className="font-semibold mb-2">Fast Generation</h4>
                <p className="text-sm text-muted-foreground">
                  Generate 1K images in just 3 seconds with optimized performance
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
'use client';

import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';
import { translateTone, type ToneTranslatorInput, type ToneTranslatorOutput } from '@/ai/flows/tone-translator';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Languages, Smile, Angry } from 'lucide-react';
import { useToast } from "@/hooks/use-toast";
import { cn } from '@/lib/utils';

// Content dictionary for multilingual support
const content = {
  en: {
    title: (mode: 'happy' | 'angry') => (mode === 'happy' ? 'Happy Translator' : 'Anger Translator'),
    description: (mode: 'happy' | 'angry') => (mode === 'happy'
      ? 'Type a neutral or negative message and translate it into a positive, uplifting one!'
      : 'Type the polite or corporate quote here and translate it into the true message'),
    placeholder: 'Enter the message to translate...',
    buttonText: (mode: 'happy' | 'angry') => (mode === 'happy' ? 'Translate Happiness' : 'Translate Anger'),
    loadingText: (mode: 'happy' | 'angry') => (mode === 'happy' ? 'Spreading Joy...' : 'Getting Angry...'),
    switchMode: (mode: 'happy' | 'angry') => `Switch to ${mode === 'happy' ? 'Angry' : 'Happy'}`,
    switchLanguage: 'عربي',
    alertMessage: "Please enter a message to translate!",
    errorMessage: "Oops! Something went wrong...",
  },
  ar: {
    title: (mode: 'happy' | 'angry') => (mode === 'happy' ? 'مترجم السعادة' : 'مترجم الغضب'),
    description: (mode: 'happy' | 'angry') => (mode === 'happy'
      ? 'اكتب رسالة محايدة أو سلبية وحولها إلى رسالة إيجابية ملهمة!'
      : 'اكتب الاقتباس المهذب أو الرسمي هنا وترجمه إلى الرسالة الحقيقية'),
    placeholder: 'أدخل الرسالة للترجمة...',
    buttonText: (mode: 'happy' | 'angry') => (mode === 'happy' ? 'ترجمة السعادة' : 'ترجمة الغضب'),
    loadingText: (mode: 'happy' | 'angry') => (mode === 'happy' ? 'نشر الفرح...' : 'الشعور بالغضب...'),
    switchMode: (mode: 'happy' | 'angry') => `التبديل إلى ${mode === 'happy' ? 'الغضب' : 'السعادة'}`,
    switchLanguage: 'English',
    alertMessage: "!الرجاء إدخال رسالة لترجمتها",
    errorMessage: "...عفوًا! حدث خطأ ما",
  }
};

export default function MoodSpeak() {
  const mountRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const shapesRef = useRef<THREE.Mesh[]>([]);
  const animationFrameId = useRef<number | null>(null);

  const [message, setMessage] = useState('');
  const [translation, setTranslation] = useState<ToneTranslatorOutput | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [mode, setMode] = useState<'happy' | 'angry'>('happy');
  const [language, setLanguage] = useState<'en' | 'ar'>('en');
  const [isClient, setIsClient] = useState(false);

  const { toast } = useToast();

  // Ensure code runs only on the client
  useEffect(() => {
    setIsClient(true);
  }, []);

  const currentLang = content[language];

  const translateMessage = useCallback(async () => {
    if (!message.trim()) {
      toast({
        title: "Input Required",
        description: currentLang.alertMessage,
        variant: "destructive",
      });
      return;
    }
    setIsLoading(true);
    setTranslation(null); // Clear previous translation
    try {
      const input: ToneTranslatorInput = { message, tone: mode };
      const result = await translateTone(input);
      setTranslation(result);
    } catch (error) {
      console.error('Error translating message:', error);
      toast({
        title: "Translation Error",
        description: currentLang.errorMessage,
        variant: "destructive",
      });
      setTranslation({ translatedText: currentLang.errorMessage, emoji: '😅' });
    } finally {
      setIsLoading(false);
    }
  }, [message, mode, toast, currentLang]);

  const toggleMode = useCallback(() => {
    setMode(prevMode => {
      const newMode = prevMode === 'happy' ? 'angry' : 'happy';
      setTranslation(null); // Clear translation on mode switch
      return newMode;
    });
  }, []);

  const toggleLanguage = useCallback(() => {
    setLanguage(prevLang => (prevLang === 'en' ? 'ar' : 'en'));
  }, []);

  // Update body attributes for theme and language direction
  useEffect(() => {
    if (isClient) {
      document.body.setAttribute('data-theme', mode);
      document.body.setAttribute('dir', language === 'ar' ? 'rtl' : 'ltr');
    }
  }, [mode, language, isClient]);

  // Three.js scene setup and animation
  useEffect(() => {
    if (!isClient || !mountRef.current) return;

    // Cleanup previous instance if exists
    if (animationFrameId.current) {
      cancelAnimationFrame(animationFrameId.current);
    }
    if (rendererRef.current) {
       if (mountRef.current && mountRef.current.contains(rendererRef.current.domElement)) {
           mountRef.current.removeChild(rendererRef.current.domElement);
       }
       rendererRef.current.dispose();
    }
    shapesRef.current.forEach(shape => {
       shape.geometry.dispose();
       (shape.material as THREE.Material).dispose(); // Cast to Material
     });
     shapesRef.current = [];


    const scene = new THREE.Scene();
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    cameraRef.current = camera;
    camera.position.z = 5;

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    rendererRef.current = renderer;
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(window.devicePixelRatio);
    mountRef.current.appendChild(renderer.domElement);


    const numShapes = 10; // Increased shapes for more visual interest
    const shapes: THREE.Mesh[] = [];

    const happyColor = new THREE.Color("hsl(var(--happy-primary))");
    const angryColor = new THREE.Color("hsl(var(--angry-primary))");
    const shapeColor = mode === 'happy' ? happyColor : angryColor;


    for (let i = 0; i < numShapes; i++) {
      // Simple geometry (e.g., circle or tetrahedron) for performance
       const geometry = Math.random() > 0.5
         ? new THREE.CircleGeometry(0.3 + Math.random() * 0.2, 16) // Smoother circles
         : new THREE.TetrahedronGeometry(0.3 + Math.random() * 0.2);


      const material = new THREE.MeshBasicMaterial({
        color: shapeColor,
        transparent: true,
        opacity: 0.3 + Math.random() * 0.3, // Vary opacity
        side: THREE.DoubleSide,
      });

      const shape = new THREE.Mesh(geometry, material);
      shape.position.set(
        (Math.random() - 0.5) * 8,
        (Math.random() - 0.5) * 8,
        (Math.random() - 0.5) * 2 // Allow some z-depth variation
      );
       shape.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);

       shape.userData.rotationSpeed = {
                x: (Math.random() - 0.5) * 0.01,
                y: (Math.random() - 0.5) * 0.01,
                z: (Math.random() - 0.5) * 0.01,
              };
       shape.userData.moveSpeed = {
        x: (Math.random() - 0.5) * 0.015,
        y: (Math.random() - 0.5) * 0.015
      };

      shapes.push(shape);
      scene.add(shape);
    }
     shapesRef.current = shapes;

    const animate = () => {
      animationFrameId.current = requestAnimationFrame(animate);

      shapesRef.current.forEach(shape => {
         shape.rotation.x += shape.userData.rotationSpeed.x;
         shape.rotation.y += shape.userData.rotationSpeed.y;
         shape.rotation.z += shape.userData.rotationSpeed.z;

        shape.position.x += shape.userData.moveSpeed.x;
        shape.position.y += shape.userData.moveSpeed.y;

        // Wrap around edges
        if (shape.position.x > camera.right + 1) shape.position.x = camera.left - 1;
        if (shape.position.x < camera.left - 1) shape.position.x = camera.right + 1;
        if (shape.position.y > camera.top + 1) shape.position.y = camera.bottom - 1;
        if (shape.position.y < camera.bottom - 1) shape.position.y = camera.top + 1;

        // Subtle pulsation
        const scale = 1 + Math.sin(Date.now() * 0.001 + shape.id) * 0.05;
        shape.scale.set(scale, scale, scale);
      });

       // Update colors smoothly on mode change
       const targetColor = mode === 'happy' ? happyColor : angryColor;
       shapesRef.current.forEach(shape => {
         if (shape.material instanceof THREE.MeshBasicMaterial) { // Type guard
           shape.material.color.lerp(targetColor, 0.05); // Smooth transition
         }
       });

      renderer.render(scene, camera);
    };

    animate();

    const handleResize = () => {
        if (cameraRef.current && rendererRef.current) {
            const width = window.innerWidth;
            const height = window.innerHeight;
            cameraRef.current.aspect = width / height;
            cameraRef.current.updateProjectionMatrix();
            rendererRef.current.setSize(width, height);
        }
    };

    window.addEventListener('resize', handleResize);

    // Cleanup function
    return () => {
      window.removeEventListener('resize', handleResize);
      if (animationFrameId.current) {
        cancelAnimationFrame(animationFrameId.current);
      }
      // Ensure renderer and shapes are cleaned up even if component unmounts quickly
      if (rendererRef.current) {
        if (mountRef.current && mountRef.current.contains(rendererRef.current.domElement)) {
            mountRef.current.removeChild(rendererRef.current.domElement);
        }
        rendererRef.current.dispose();
        rendererRef.current = null;
      }
      shapesRef.current.forEach(shape => {
          if (shape.geometry) shape.geometry.dispose();
          if (shape.material) (shape.material as THREE.Material).dispose();
      });
      shapesRef.current = [];
      if(sceneRef.current) {
          sceneRef.current.clear(); // Clear the scene
      }

    };
  }, [isClient, mode]); // Re-run effect when mode changes or client status changes


  if (!isClient) {
    // Render nothing or a loading indicator on the server
    return null;
  }

  return (
    <div className="relative w-screen h-screen overflow-hidden">
      {/* Three.js Canvas Container */}
      <div ref={mountRef} className="absolute inset-0 z-0" />

      {/* UI Content Container */}
      <div className={cn(
        "absolute inset-0 z-10 flex flex-col items-center justify-center p-5 text-center text-foreground transition-colors duration-300",
        language === 'ar' ? 'font-[var(--font-ar)]' : 'font-[var(--font-en)]'
      )}>

        {/* Top Buttons */}
        <div className={cn(
          "absolute top-5 flex gap-2",
          language === 'ar' ? 'left-5' : 'right-5'
        )}>
          <Button
            onClick={toggleMode}
            variant="outline"
            size="sm"
            className="btn-themed min-w-[120px]"
          >
            {mode === 'happy' ? <Angry className="mr-2 h-4 w-4" /> : <Smile className="mr-2 h-4 w-4" />}
            {currentLang.switchMode(mode)}
          </Button>
          <Button
            onClick={toggleLanguage}
            variant="outline"
            size="sm"
            className="btn-themed min-w-[100px]"
          >
            <Languages className="mr-2 h-4 w-4" />
            {currentLang.switchLanguage}
          </Button>
        </div>

        {/* Main Content */}
        <div className="flex flex-col items-center gap-4 max-w-md w-full">
           <h1 className={cn(
             "text-3xl font-bold uppercase tracking-wider mb-2 text-primary",
              language === 'ar' ? 'font-[var(--font-ar)]' : 'font-[Georgia,serif]' // Specific font for title
           )}>
             {currentLang.title(mode)}
           </h1>
          <p className="text-sm text-foreground/80 mb-5 max-w-xs leading-relaxed">
            {currentLang.description(mode)}
          </p>

          <Input
            type="text"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder={currentLang.placeholder}
            className="input-themed w-full text-base md:text-sm"
            onKeyPress={(e) => e.key === 'Enter' && !isLoading && translateMessage()}
            disabled={isLoading}
          />
          <Button
            onClick={translateMessage}
            disabled={isLoading}
            className="btn-themed w-full text-base"
            size="lg"
          >
            {isLoading ? currentLang.loadingText(mode) : currentLang.buttonText(mode)}
          </Button>

          {/* Translation Result */}
          {translation && (
            <Card className="card-themed w-full mt-5 p-5">
              <CardContent className="p-0 flex flex-col items-center gap-4">
                 <p className={cn(
                    "text-lg font-bold uppercase tracking-wide text-primary leading-normal",
                     language === 'ar' ? 'font-[var(--font-ar)]' : 'font-[Georgia,serif]'
                   )}>
                   {translation.translatedText}
                 </p>
                <div className="text-5xl">{translation.emoji}</div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}

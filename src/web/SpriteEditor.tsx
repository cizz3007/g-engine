import { 
  ChevronDown, 
  Image, 
  Settings, 
  Play, 
  Pause, 
  Square, 
  RotateCw, 
  FlipHorizontal, 
  FlipVertical,
  Layers,
  Collision,
  Palette,
  Download,
  Upload,
  Trash2,
  Plus,
  Search,
  Grid3X3,
  Eye,
  EyeOff
} from 'lucide-react';
import React, { useState, useEffect, useRef, useCallback } from 'react';

import { Sprite, Animation, AnimationFrame } from '../core/Sprite';
import { SpriteManager, SpriteResource, SpriteSheet } from '../core/SpriteManager';
import { Vector2 } from '../math/Vector2';
import { AABB, CollisionShapeType } from '../physics/CollisionShape';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { 
  Command, 
  CommandEmpty, 
  CommandGroup, 
  CommandInput, 
  CommandItem, 
  CommandList 
} from '@/components/ui/command';
import { 
  Dialog, 
  DialogContent, 
  DialogDescription, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger 
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { 
  Popover, 
  PopoverContent, 
  PopoverTrigger 
} from '@/components/ui/popover';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';


interface SpriteEditorProps {
  className?: string;
}

interface SpritePreviewProps {
  sprite: Sprite;
  width: number;
  height: number;
  showCollision?: boolean;
}

/**
 * 스프라이트 미리보기 컴포넌트
 */
const SpritePreview: React.FC<SpritePreviewProps> = ({ 
  sprite, 
  width, 
  height, 
  showCollision = false 
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // 캔버스 초기화
    ctx.clearRect(0, 0, width, height);
    
    // 배경 그리기
    ctx.fillStyle = '#f0f0f0';
    ctx.fillRect(0, 0, width, height);
    
    // 체크무늬 패턴 (투명도 표시용)
    const gridSize = 10;
    ctx.fillStyle = '#e0e0e0';
    for (let x = 0; x < width; x += gridSize * 2) {
      for (let y = 0; y < height; y += gridSize * 2) {
        ctx.fillRect(x, y, gridSize, gridSize);
      }
    }

    // 스프라이트 그리기
    if (sprite['image'] && sprite['image'].loaded && sprite['image'].element) {
      const image = sprite['image'].element;
      const sourceRect = sprite['sourceRect'] || { x: 0, y: 0, width: image.naturalWidth, height: image.naturalHeight };
      
      ctx.drawImage(
        image,
        sourceRect.x, sourceRect.y, sourceRect.width, sourceRect.height,
        0, 0, width, height
      );
    }

    // 충돌 영역 표시
    if (showCollision) {
      const collisionShape = sprite.getCollisionShape();
      if (collisionShape && collisionShape.type === CollisionShapeType.AABB) {
        const aabb = collisionShape as AABB;
        ctx.strokeStyle = '#ff0000';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 5]);
        
        const scaleX = width / (sprite['destRect']?.width || 1);
        const scaleY = height / (sprite['destRect']?.height || 1);
        
        ctx.strokeRect(
          aabb.position.x * scaleX - aabb.width * scaleX * 0.5,
          aabb.position.y * scaleY - aabb.height * scaleY * 0.5,
          aabb.width * scaleX,
          aabb.height * scaleY
        );
      }
    }
  }, [sprite, width, height, showCollision]);

  return (
    <canvas
      ref={canvasRef}
      width={width}
      height={height}
      className="border border-gray-300 rounded-md"
    />
  );
};

/**
 * 스프라이트 편집기 메인 컴포넌트
 */
export const SpriteEditor: React.FC<SpriteEditorProps> = ({ className }) => {
  const [selectedSprite, setSelectedSprite] = useState<Sprite | null>(null);
  const [spriteManager] = useState(() => SpriteManager.getInstance());
  const [sprites, setSprites] = useState<SpriteResource[]>([]);
  const [spriteSheets, setSpriteSheets] = useState<SpriteSheet[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [showCollision, setShowCollision] = useState(true);
  const [selectedTab, setSelectedTab] = useState('properties');

  // 스프라이트 속성 상태
  const [spriteName, setSpriteName] = useState('');
  const [spriteAlpha, setSpriteAlpha] = useState(1.0);
  const [spriteRotation, setSpriteRotation] = useState(0);
  const [spriteScaleX, setSpriteScaleX] = useState(1.0);
  const [spriteScaleY, setSpriteScaleY] = useState(1.0);
  const [spriteFlipX, setSpriteFlipX] = useState(false);
  const [spriteFlipY, setSpriteFlipY] = useState(false);

  // 충돌 영역 상태
  const [collisionType, setCollisionType] = useState<CollisionShapeType>(CollisionShapeType.AABB);
  const [collisionWidth, setCollisionWidth] = useState(32);
  const [collisionHeight, setCollisionHeight] = useState(32);
  const [collisionOffsetX, setCollisionOffsetX] = useState(0);
  const [collisionOffsetY, setCollisionOffsetY] = useState(0);

  // 애니메이션 상태
  const [animations, setAnimations] = useState<Animation[]>([]);
  const [currentAnimation, setCurrentAnimation] = useState<string>('');
  const [isPlaying, setIsPlaying] = useState(false);

  // 파일 업로드 상태
  const [isUploading, setIsUploading] = useState(false);

  // 스프라이트 목록 로드
  useEffect(() => {
    loadSprites();
  }, []);

  // 선택된 스프라이트 변경 시 속성 업데이트
  useEffect(() => {
    if (selectedSprite) {
      updateSpriteProperties();
    }
  }, [selectedSprite]);

  const loadSprites = useCallback(async () => {
    try {
      // 기본 리소스 폴더의 스프라이트들 로드
      const resourcePath = '/src/resources/';
      const spriteFiles = [
        'Agu_Digitama.png',
        'Agu2006_Digitama.png',
        'Angora_Digitama.png',
        'Baku_Digitama.png',
        'Bear_Digitama.png',
        'V_Digitama.png'
      ];

      for (const file of spriteFiles) {
        try {
          await spriteManager.loadSprite(file, resourcePath + file, file.replace('.png', ''));
        } catch (error) {
          console.warn(`Failed to load sprite: ${file}`, error);
        }
      }

      // 로드된 스프라이트들 가져오기
      const loadedSprites = spriteManager.getAllSpriteIds().map(id => {
        const info = spriteManager.getSpriteInfo(id);
        return info!;
      });

      setSprites(loadedSprites);
    } catch (error) {
      console.error('Failed to load sprites:', error);
    }
  }, [spriteManager]);

  const updateSpriteProperties = useCallback(() => {
    if (!selectedSprite) return;

    setSpriteAlpha(selectedSprite.alpha);
    setSpriteRotation(selectedSprite.rotation);
    setSpriteScaleX(selectedSprite.scale.x);
    setSpriteScaleY(selectedSprite.scale.y);
    setSpriteFlipX(selectedSprite.flipX);
    setSpriteFlipY(selectedSprite.flipY);

    // 충돌 영역 정보 업데이트
    const collisionShape = selectedSprite.getCollisionShape();
    if (collisionShape) {
      setCollisionType(collisionShape.type);
      if (collisionShape.type === CollisionShapeType.AABB) {
        const aabb = collisionShape as AABB;
        setCollisionWidth(aabb.width);
        setCollisionHeight(aabb.height);
      }
    }

    // 애니메이션 목록 업데이트
    // Note: Sprite 클래스의 private animations에 접근할 수 없으므로 
    // 별도로 관리해야 할 수 있습니다.
  }, [selectedSprite]);

  const handleSpriteSelect = useCallback((sprite: Sprite) => {
    setSelectedSprite(sprite);
  }, []);

  const handlePropertyChange = useCallback((property: string, value: any) => {
    if (!selectedSprite) return;

    switch (property) {
      case 'alpha':
        selectedSprite.alpha = value;
        setSpriteAlpha(value);
        break;
      case 'rotation':
        selectedSprite.rotation = value;
        setSpriteRotation(value);
        break;
      case 'scaleX':
        selectedSprite.scale.x = value;
        setSpriteScaleX(value);
        break;
      case 'scaleY':
        selectedSprite.scale.y = value;
        setSpriteScaleY(value);
        break;
      case 'flipX':
        selectedSprite.flipX = value;
        setSpriteFlipX(value);
        break;
      case 'flipY':
        selectedSprite.flipY = value;
        setSpriteFlipY(value);
        break;
    }
  }, [selectedSprite]);

  const handleCollisionChange = useCallback(() => {
    if (!selectedSprite) return;

    let collisionShape: AABB;
    
    switch (collisionType) {
      case CollisionShapeType.AABB:
        collisionShape = new AABB(
          new Vector2(collisionOffsetX, collisionOffsetY),
          collisionWidth,
          collisionHeight
        );
        break;
      default:
        collisionShape = new AABB(
          new Vector2(collisionOffsetX, collisionOffsetY),
          collisionWidth,
          collisionHeight
        );
    }

    selectedSprite.setCollisionShape(collisionShape);
    selectedSprite.setCollisionOffset(new Vector2(collisionOffsetX, collisionOffsetY));
  }, [selectedSprite, collisionType, collisionWidth, collisionHeight, collisionOffsetX, collisionOffsetY]);

  const handleFileUpload = useCallback(async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files || files.length === 0) return;

    setIsUploading(true);
    
    try {
      for (const file of Array.from(files)) {
        if (file.type.startsWith('image/')) {
          const id = file.name.replace(/\.[^/.]+$/, '');
          const url = URL.createObjectURL(file);
          
          await spriteManager.loadSprite(id, url, id);
        }
      }
      
      // 스프라이트 목록 새로고침
      loadSprites();
    } catch (error) {
      console.error('Failed to upload files:', error);
    } finally {
      setIsUploading(false);
    }
  }, [spriteManager, loadSprites]);

  const handleAnimationPlay = useCallback(() => {
    if (!selectedSprite || !currentAnimation) return;
    
    selectedSprite.playAnimation(currentAnimation);
    setIsPlaying(true);
  }, [selectedSprite, currentAnimation]);

  const handleAnimationPause = useCallback(() => {
    if (!selectedSprite) return;
    
    selectedSprite.stopAnimation();
    setIsPlaying(false);
  }, [selectedSprite]);

  const filteredSprites = sprites.filter(sprite =>
    sprite.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    sprite.id.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className={`flex h-full ${className}`}>
      {/* 왼쪽 사이드바 - 스프라이트 목록 */}
      <div className="w-80 border-r border-gray-200 p-4 space-y-4">
        <div className="space-y-2">
          <Label htmlFor="search">스프라이트 검색</Label>
          <div className="relative">
            <Search className="absolute left-2 top-2.5 h-4 w-4 text-gray-400" />
            <Input
              id="search"
              placeholder="스프라이트 검색..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-8"
            />
          </div>
        </div>

        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold">스프라이트</h3>
          <Dialog>
            <DialogTrigger asChild>
              <Button size="sm" variant="outline">
                <Plus className="h-4 w-4 mr-2" />
                추가
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>스프라이트 추가</DialogTitle>
                <DialogDescription>
                  새 스프라이트 이미지를 업로드하세요.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="sprite-upload">이미지 파일 선택</Label>
                  <Input
                    id="sprite-upload"
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleFileUpload}
                    disabled={isUploading}
                  />
                </div>
                {isUploading && (
                  <div className="text-sm text-gray-500">
                    업로드 중...
                  </div>
                )}
              </div>
            </DialogContent>
          </Dialog>
        </div>

        <ScrollArea className="h-96">
          <div className="space-y-2">
            {filteredSprites.map((sprite) => (
              <Card
                key={sprite.id}
                className={`cursor-pointer transition-colors ${
                  selectedSprite === sprite.sprite
                    ? 'border-blue-500 bg-blue-50'
                    : 'hover:bg-gray-50'
                }`}
                onClick={() => handleSpriteSelect(sprite.sprite)}
              >
                <CardContent className="p-3">
                  <div className="flex items-center space-x-3">
                    <div className="w-12 h-12 bg-gray-100 rounded flex items-center justify-center">
                      <Image className="h-6 w-6 text-gray-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{sprite.name}</p>
                      <p className="text-xs text-gray-500">
                        {sprite.width} × {sprite.height}
                      </p>
                    </div>
                    <Badge variant={sprite.loaded ? "default" : "secondary"}>
                      {sprite.loaded ? "로드됨" : "로딩중"}
                    </Badge>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </ScrollArea>
      </div>

      {/* 메인 편집 영역 */}
      <div className="flex-1 p-6">
        {selectedSprite ? (
          <div className="space-y-6">
            {/* 스프라이트 미리보기 */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span>스프라이트 미리보기</span>
                  <div className="flex items-center space-x-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setShowCollision(!showCollision)}
                    >
                      {showCollision ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      충돌 영역
                    </Button>
                  </div>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex justify-center">
                  <SpritePreview
                    sprite={selectedSprite}
                    width={300}
                    height={300}
                    showCollision={showCollision}
                  />
                </div>
              </CardContent>
            </Card>

            {/* 편집 탭 */}
            <Tabs value={selectedTab} onValueChange={setSelectedTab}>
              <TabsList className="grid w-full grid-cols-4">
                <TabsTrigger value="properties">속성</TabsTrigger>
                <TabsTrigger value="collision">충돌 영역</TabsTrigger>
                <TabsTrigger value="animation">애니메이션</TabsTrigger>
                <TabsTrigger value="advanced">고급</TabsTrigger>
              </TabsList>

              {/* 속성 탭 */}
              <TabsContent value="properties" className="space-y-4">
                <Card>
                  <CardHeader>
                    <CardTitle>기본 속성</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="alpha">투명도</Label>
                        <Slider
                          id="alpha"
                          min={0}
                          max={1}
                          step={0.01}
                          value={[spriteAlpha]}
                          onValueChange={([value]) => handlePropertyChange('alpha', value)}
                        />
                        <span className="text-sm text-gray-500">{spriteAlpha.toFixed(2)}</span>
                      </div>
                      <div>
                        <Label htmlFor="rotation">회전</Label>
                        <Slider
                          id="rotation"
                          min={-180}
                          max={180}
                          step={1}
                          value={[spriteRotation]}
                          onValueChange={([value]) => handlePropertyChange('rotation', value)}
                        />
                        <span className="text-sm text-gray-500">{spriteRotation}°</span>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="scaleX">X 스케일</Label>
                        <Slider
                          id="scaleX"
                          min={0.1}
                          max={3}
                          step={0.1}
                          value={[spriteScaleX]}
                          onValueChange={([value]) => handlePropertyChange('scaleX', value)}
                        />
                        <span className="text-sm text-gray-500">{spriteScaleX.toFixed(1)}</span>
                      </div>
                      <div>
                        <Label htmlFor="scaleY">Y 스케일</Label>
                        <Slider
                          id="scaleY"
                          min={0.1}
                          max={3}
                          step={0.1}
                          value={[spriteScaleY]}
                          onValueChange={([value]) => handlePropertyChange('scaleY', value)}
                        />
                        <span className="text-sm text-gray-500">{spriteScaleY.toFixed(1)}</span>
                      </div>
                    </div>

                    <div className="flex items-center space-x-4">
                      <div className="flex items-center space-x-2">
                        <Switch
                          id="flipX"
                          checked={spriteFlipX}
                          onCheckedChange={(checked) => handlePropertyChange('flipX', checked)}
                        />
                        <Label htmlFor="flipX">X축 뒤집기</Label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Switch
                          id="flipY"
                          checked={spriteFlipY}
                          onCheckedChange={(checked) => handlePropertyChange('flipY', checked)}
                        />
                        <Label htmlFor="flipY">Y축 뒤집기</Label>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* 충돌 영역 탭 */}
              <TabsContent value="collision" className="space-y-4">
                <Card>
                  <CardHeader>
                    <CardTitle>충돌 영역 설정</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <Label htmlFor="collisionType">충돌 형태</Label>
                      <Select value={collisionType} onValueChange={(value) => setCollisionType(value as CollisionShapeType)}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value={CollisionShapeType.AABB}>사각형 (AABB)</SelectItem>
                          <SelectItem value={CollisionShapeType.CIRCLE}>원형</SelectItem>
                          <SelectItem value={CollisionShapeType.POLYGON}>다각형</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="collisionWidth">너비</Label>
                        <Input
                          id="collisionWidth"
                          type="number"
                          value={collisionWidth}
                          onChange={(e) => setCollisionWidth(Number(e.target.value))}
                          onBlur={handleCollisionChange}
                        />
                      </div>
                      <div>
                        <Label htmlFor="collisionHeight">높이</Label>
                        <Input
                          id="collisionHeight"
                          type="number"
                          value={collisionHeight}
                          onChange={(e) => setCollisionHeight(Number(e.target.value))}
                          onBlur={handleCollisionChange}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="collisionOffsetX">X 오프셋</Label>
                        <Input
                          id="collisionOffsetX"
                          type="number"
                          value={collisionOffsetX}
                          onChange={(e) => setCollisionOffsetX(Number(e.target.value))}
                          onBlur={handleCollisionChange}
                        />
                      </div>
                      <div>
                        <Label htmlFor="collisionOffsetY">Y 오프셋</Label>
                        <Input
                          id="collisionOffsetY"
                          type="number"
                          value={collisionOffsetY}
                          onChange={(e) => setCollisionOffsetY(Number(e.target.value))}
                          onBlur={handleCollisionChange}
                        />
                      </div>
                    </div>

                    <Button onClick={handleCollisionChange} className="w-full">
                      충돌 영역 적용
                    </Button>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* 애니메이션 탭 */}
              <TabsContent value="animation" className="space-y-4">
                <Card>
                  <CardHeader>
                    <CardTitle>애니메이션 제어</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex items-center space-x-2">
                      <Button onClick={handleAnimationPlay} disabled={!currentAnimation}>
                        <Play className="h-4 w-4 mr-2" />
                        재생
                      </Button>
                      <Button onClick={handleAnimationPause} variant="outline">
                        <Pause className="h-4 w-4 mr-2" />
                        일시정지
                      </Button>
                      <Button onClick={handleAnimationPause} variant="outline">
                        <Square className="h-4 w-4 mr-2" />
                        정지
                      </Button>
                    </div>

                    <div>
                      <Label htmlFor="animationSelect">애니메이션 선택</Label>
                      <Select value={currentAnimation} onValueChange={setCurrentAnimation}>
                        <SelectTrigger>
                          <SelectValue placeholder="애니메이션을 선택하세요" />
                        </SelectTrigger>
                        <SelectContent>
                          {animations.map((anim) => (
                            <SelectItem key={anim.name} value={anim.name}>
                              {anim.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="text-sm text-gray-500">
                      애니메이션을 추가하려면 스프라이트 시트를 사용하거나 
                      프레임별로 수동으로 설정하세요.
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* 고급 탭 */}
              <TabsContent value="advanced" className="space-y-4">
                <Card>
                  <CardHeader>
                    <CardTitle>고급 설정</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <Button variant="outline" className="w-full">
                        <Download className="h-4 w-4 mr-2" />
                        내보내기
                      </Button>
                      <Button variant="outline" className="w-full">
                        <Upload className="h-4 w-4 mr-2" />
                        가져오기
                      </Button>
                    </div>

                    <Separator />

                    <div className="space-y-2">
                      <Label>성능 통계</Label>
                      <div className="text-sm text-gray-600 space-y-1">
                        <div>총 스프라이트: {spriteManager.getStats().totalSprites}</div>
                        <div>활성 스프라이트: {spriteManager.getStats().activeSprites}</div>
                        <div>메모리 사용량: {(spriteManager.getStats().memoryUsage / 1024 / 1024).toFixed(2)} MB</div>
                      </div>
                    </div>

                    <Button 
                      variant="destructive" 
                      className="w-full"
                      onClick={() => spriteManager.optimizeMemory()}
                    >
                      <Trash2 className="h-4 w-4 mr-2" />
                      메모리 최적화
                    </Button>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </div>
        ) : (
          <div className="flex items-center justify-center h-full text-gray-500">
            <div className="text-center">
              <Image className="h-16 w-16 mx-auto mb-4 text-gray-300" />
              <p>편집할 스프라이트를 선택하세요</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

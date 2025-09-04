import { ImageIcon, PlusIcon, SearchIcon, TrashIcon } from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';

import {
  SpriteManager,
  SpriteResource,
  SpriteSheet,
} from '../core/SpriteManager';

import { Button } from './ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from './ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from './ui/dialog';
import { Input } from './ui/input';
import { Label } from './ui/label';

interface SpriteEditorProps {
  onSpriteSelect?: (sprite: SpriteResource) => void;
  onSpriteSheetSelect?: (spriteSheet: SpriteSheet) => void;
}

export const SpriteEditor: React.FC<SpriteEditorProps> = ({
  onSpriteSelect,
  onSpriteSheetSelect,
}) => {
  const [sprites, setSprites] = useState<SpriteResource[]>([]);
  const [spriteSheets, setSpriteSheets] = useState<SpriteSheet[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSprite, setSelectedSprite] = useState<SpriteResource | null>(
    null
  );
  const [selectedSpriteSheet, setSelectedSpriteSheet] =
    useState<SpriteSheet | null>(null);
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [newSpriteData, setNewSpriteData] = useState({
    id: '',
    name: '',
    path: '',
    tileWidth: 32,
    tileHeight: 32,
  });

  const fileInputRef = useRef<HTMLInputElement>(null);
  const spriteManager = SpriteManager.getInstance();

  // 스프라이트 목록 로드
  useEffect(() => {
    loadSprites();
  }, []);

  const loadSprites = () => {
    const spriteIds = spriteManager.getAllSpriteIds();
    const spriteSheetIds = spriteManager.getAllSpriteSheetIds();

    const loadedSprites = spriteIds
      .map(id => spriteManager.getSpriteInfo(id))
      .filter(Boolean) as SpriteResource[];
    const loadedSpriteSheets = spriteSheetIds
      .map(id => spriteManager.getSpriteSheetInfo(id))
      .filter(Boolean) as SpriteSheet[];

    setSprites(loadedSprites);
    setSpriteSheets(loadedSpriteSheets);
  };

  const handleFileUpload = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      const id = newSpriteData.id || file.name.split('.')[0] || 'sprite';
      const name = newSpriteData.name || file.name.split('.')[0] || 'sprite';
      const path = URL.createObjectURL(file);

      if (newSpriteData.tileWidth > 0 && newSpriteData.tileHeight > 0) {
        // 스프라이트 시트로 로드
        await spriteManager.loadSpriteSheet(
          id,
          path,
          newSpriteData.tileWidth,
          newSpriteData.tileHeight,
          name
        );
      } else {
        // 일반 스프라이트로 로드
        await spriteManager.loadSprite(id, path, name);
      }

      loadSprites();
      setShowAddDialog(false);
      setNewSpriteData({
        id: '',
        name: '',
        path: '',
        tileWidth: 32,
        tileHeight: 32,
      });
    } catch (error) {
      console.error('Failed to load sprite:', error);
    }
  };

  const handleSpriteClick = (sprite: SpriteResource) => {
    setSelectedSprite(sprite);
    onSpriteSelect?.(sprite);
  };

  const handleSpriteSheetClick = (spriteSheet: SpriteSheet) => {
    setSelectedSpriteSheet(spriteSheet);
    onSpriteSheetSelect?.(spriteSheet);
  };

  const handleDeleteSprite = (id: string) => {
    spriteManager.unloadSprite(id);
    loadSprites();
  };

  const handleDeleteSpriteSheet = (id: string) => {
    spriteManager.unloadSprite(id);
    loadSprites();
  };

  const filteredSprites = sprites.filter(
    sprite =>
      sprite.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      sprite.id.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredSpriteSheets = spriteSheets.filter(
    sheet =>
      sheet.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      sheet.id.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className='w-full h-full flex flex-col gap-4'>
      {/* 헤더 */}
      <div className='flex items-center justify-between'>
        <h2 className='text-2xl font-bold'>스프라이트 편집기</h2>
        <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
          <DialogTrigger asChild>
            <Button>
              <PlusIcon className='w-4 h-4 mr-2' />
              스프라이트 추가
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>새 스프라이트 추가</DialogTitle>
              <DialogDescription>
                이미지 파일을 업로드하여 스프라이트를 추가하세요.
              </DialogDescription>
            </DialogHeader>
            <div className='space-y-4'>
              <div>
                <Label htmlFor='sprite-id'>ID</Label>
                <Input
                  id='sprite-id'
                  value={newSpriteData.id}
                  onChange={e =>
                    setNewSpriteData(prev => ({ ...prev, id: e.target.value }))
                  }
                  placeholder='고유 ID 입력'
                />
              </div>
              <div>
                <Label htmlFor='sprite-name'>이름</Label>
                <Input
                  id='sprite-name'
                  value={newSpriteData.name}
                  onChange={e =>
                    setNewSpriteData(prev => ({
                      ...prev,
                      name: e.target.value,
                    }))
                  }
                  placeholder='표시 이름 입력'
                />
              </div>
              <div className='grid grid-cols-2 gap-4'>
                <div>
                  <Label htmlFor='tile-width'>타일 너비</Label>
                  <Input
                    id='tile-width'
                    type='number'
                    value={newSpriteData.tileWidth}
                    onChange={e =>
                      setNewSpriteData(prev => ({
                        ...prev,
                        tileWidth: parseInt(e.target.value) || 0,
                      }))
                    }
                    placeholder='32'
                  />
                </div>
                <div>
                  <Label htmlFor='tile-height'>타일 높이</Label>
                  <Input
                    id='tile-height'
                    type='number'
                    value={newSpriteData.tileHeight}
                    onChange={e =>
                      setNewSpriteData(prev => ({
                        ...prev,
                        tileHeight: parseInt(e.target.value) || 0,
                      }))
                    }
                    placeholder='32'
                  />
                </div>
              </div>
              <div>
                <Label htmlFor='file-upload'>이미지 파일</Label>
                <Input
                  ref={fileInputRef}
                  id='file-upload'
                  type='file'
                  accept='image/*'
                  onChange={handleFileUpload}
                />
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* 검색 */}
      <div className='relative'>
        <SearchIcon className='absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4' />
        <Input
          placeholder='스프라이트 검색...'
          value={searchQuery}
          onChange={e => setSearchQuery(e.target.value)}
          className='pl-10'
        />
      </div>

      {/* 스프라이트 목록 */}
      <div className='flex-1 overflow-auto'>
        <div className='space-y-4'>
          {/* 일반 스프라이트 */}
          {filteredSprites.length > 0 && (
            <div>
              <h3 className='text-lg font-semibold mb-2'>스프라이트</h3>
              <div className='grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4'>
                {filteredSprites.map(sprite => (
                  <Card
                    key={sprite.id}
                    className={`cursor-pointer transition-colors ${
                      selectedSprite?.id === sprite.id
                        ? 'ring-2 ring-blue-500'
                        : ''
                    }`}
                    onClick={() => handleSpriteClick(sprite)}
                  >
                    <CardHeader className='p-2'>
                      <div className='aspect-square bg-gray-100 rounded flex items-center justify-center'>
                        {sprite.loaded ? (
                          <img
                            src={sprite.path}
                            alt={sprite.name}
                            className='w-full h-full object-contain'
                          />
                        ) : (
                          <ImageIcon className='w-8 h-8 text-gray-400' />
                        )}
                      </div>
                    </CardHeader>
                    <CardContent className='p-2'>
                      <CardTitle className='text-sm'>{sprite.name}</CardTitle>
                      <CardDescription className='text-xs'>
                        {sprite.width} × {sprite.height}
                      </CardDescription>
                      <div className='flex justify-end mt-2'>
                        <Button
                          size='sm'
                          variant='destructive'
                          onClick={e => {
                            e.stopPropagation();
                            handleDeleteSprite(sprite.id);
                          }}
                        >
                          <TrashIcon className='w-3 h-3' />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          )}

          {/* 스프라이트 시트 */}
          {filteredSpriteSheets.length > 0 && (
            <div>
              <h3 className='text-lg font-semibold mb-2'>스프라이트 시트</h3>
              <div className='grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4'>
                {filteredSpriteSheets.map(sheet => (
                  <Card
                    key={sheet.id}
                    className={`cursor-pointer transition-colors ${
                      selectedSpriteSheet?.id === sheet.id
                        ? 'ring-2 ring-blue-500'
                        : ''
                    }`}
                    onClick={() => handleSpriteSheetClick(sheet)}
                  >
                    <CardHeader className='p-2'>
                      <div className='aspect-square bg-gray-100 rounded flex items-center justify-center'>
                        {sheet.loaded ? (
                          <img
                            src={sheet.path}
                            alt={sheet.name}
                            className='w-full h-full object-contain'
                          />
                        ) : (
                          <ImageIcon className='w-8 h-8 text-gray-400' />
                        )}
                      </div>
                    </CardHeader>
                    <CardContent className='p-2'>
                      <CardTitle className='text-sm'>{sheet.name}</CardTitle>
                      <CardDescription className='text-xs'>
                        {sheet.tileWidth}×{sheet.tileHeight} ({sheet.columns}×
                        {sheet.rows})
                      </CardDescription>
                      <div className='flex justify-end mt-2'>
                        <Button
                          size='sm'
                          variant='destructive'
                          onClick={e => {
                            e.stopPropagation();
                            handleDeleteSpriteSheet(sheet.id);
                          }}
                        >
                          <TrashIcon className='w-3 h-3' />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          )}

          {/* 빈 상태 */}
          {filteredSprites.length === 0 &&
            filteredSpriteSheets.length === 0 && (
              <div className='text-center py-8'>
                <ImageIcon className='w-12 h-12 text-gray-400 mx-auto mb-4' />
                <p className='text-gray-500'>
                  {searchQuery
                    ? '검색 결과가 없습니다.'
                    : '스프라이트가 없습니다.'}
                </p>
              </div>
            )}
        </div>
      </div>

      {/* 선택된 스프라이트 정보 */}
      {(selectedSprite || selectedSpriteSheet) && (
        <Card>
          <CardHeader>
            <CardTitle>선택된 스프라이트 정보</CardTitle>
          </CardHeader>
          <CardContent>
            {selectedSprite && (
              <div className='space-y-2'>
                <p>
                  <strong>이름:</strong> {selectedSprite.name}
                </p>
                <p>
                  <strong>ID:</strong> {selectedSprite.id}
                </p>
                <p>
                  <strong>크기:</strong> {selectedSprite.width} ×{' '}
                  {selectedSprite.height}
                </p>
                <p>
                  <strong>경로:</strong> {selectedSprite.path}
                </p>
              </div>
            )}
            {selectedSpriteSheet && (
              <div className='space-y-2'>
                <p>
                  <strong>이름:</strong> {selectedSpriteSheet.name}
                </p>
                <p>
                  <strong>ID:</strong> {selectedSpriteSheet.id}
                </p>
                <p>
                  <strong>타일 크기:</strong> {selectedSpriteSheet.tileWidth} ×{' '}
                  {selectedSpriteSheet.tileHeight}
                </p>
                <p>
                  <strong>그리드:</strong> {selectedSpriteSheet.columns} ×{' '}
                  {selectedSpriteSheet.rows}
                </p>
                <p>
                  <strong>경로:</strong> {selectedSpriteSheet.path}
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
};

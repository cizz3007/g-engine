'use client';

import {
  CodeIcon,
  FileIcon,
  FolderIcon,
  ImageIcon,
  PauseIcon,
  PlayIcon,
  SettingsIcon,
  SquareIcon,
} from 'lucide-react';
import React, { useRef, useState } from 'react';

import { SpriteResource, SpriteSheet } from '../core/SpriteManager';

import { SpriteEditor } from './SpriteEditor';
import { Button } from './ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from './ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';

export const GameIDE: React.FC = () => {
  const [selectedSprite, setSelectedSprite] = useState<SpriteResource | null>(
    null
  );
  const [selectedSpriteSheet, setSelectedSpriteSheet] =
    useState<SpriteSheet | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const [activeTab, setActiveTab] = useState('sprites');

  const handleSpriteSelect = (sprite: SpriteResource) => {
    setSelectedSprite(sprite);
    setSelectedSpriteSheet(null);
  };

  const handleSpriteSheetSelect = (spriteSheet: SpriteSheet) => {
    setSelectedSpriteSheet(spriteSheet);
    setSelectedSprite(null);
  };

  const handleRun = () => {
    setIsRunning(!isRunning);
  };

  const handleStop = () => {
    setIsRunning(false);
  };
  const nodeRef = useRef<any>(null);

  return (
    <div className='w-full h-screen flex flex-col bg-gray-50'>
      {/* CSS 로딩 테스트 */}
      <div className='test-css-loading'>
        CSS가 제대로 로드되었습니다! 이 텍스트가 빨간 배경에 흰 글씨로 보인다면
        CSS가 정상적으로 작동하고 있습니다.
      </div>
      {/* 상단 툴바 */}
      <div className='bg-white border-b border-gray-200 px-4 py-2 flex items-center justify-between'>
        <div className='flex items-center space-x-4'>
          <h1 className='text-xl font-bold text-gray-800'>G-Engine IDE</h1>
          <div className='flex items-center space-x-2'>
            <Button
              size='sm'
              onClick={handleRun}
              variant={isRunning ? 'destructive' : 'default'}
            >
              {isRunning ? (
                <PauseIcon className='w-4 h-4 mr-1' />
              ) : (
                <PlayIcon className='w-4 h-4 mr-1' />
              )}
              {isRunning ? '일시정지' : '실행'}
            </Button>
            <Button
              size='sm'
              variant='outline'
              onClick={handleStop}
              disabled={!isRunning}
            >
              <SquareIcon className='w-4 h-4 mr-1' />
              중지
            </Button>
          </div>
        </div>
        <div className='flex items-center space-x-2'>
          <Button size='sm' variant='outline'>
            <FileIcon className='w-4 h-4 mr-1' />새 프로젝트
          </Button>
          <Button size='sm' variant='outline'>
            <FolderIcon className='w-4 h-4 mr-1' />
            열기
          </Button>
          <Button size='sm' variant='outline'>
            <SettingsIcon className='w-4 h-4 mr-1' />
            설정
          </Button>
        </div>
      </div>

      {/* 메인 컨텐츠 */}
      <div className='flex-1 flex'>
        {/* 사이드바 */}
        <div className='w-80 bg-white border-r border-gray-200 flex flex-col'>
          <Tabs
            value={activeTab}
            onValueChange={setActiveTab}
            className='flex-1 flex flex-col'
          >
            <TabsList className='grid w-full grid-cols-3'>
              <TabsTrigger value='sprites' className='flex items-center'>
                <ImageIcon className='w-4 h-4 mr-1' />
                스프라이트
              </TabsTrigger>
              <TabsTrigger value='scripts' className='flex items-center'>
                <CodeIcon className='w-4 h-4 mr-1' />
                스크립트
              </TabsTrigger>
              <TabsTrigger value='settings' className='flex items-center'>
                <SettingsIcon className='w-4 h-4 mr-1' />
                설정
              </TabsTrigger>
            </TabsList>

            <div className='flex-1 overflow-hidden'>
              <TabsContent value='sprites' className='h-full m-0'>
                <SpriteEditor
                  onSpriteSelect={handleSpriteSelect}
                  onSpriteSheetSelect={handleSpriteSheetSelect}
                />
              </TabsContent>

              <TabsContent value='scripts' className='h-full m-0'>
                <div className='p-4'>
                  <h3 className='text-lg font-semibold mb-4'>스크립트 관리</h3>
                  <div className='space-y-2'>
                    <Button className='w-full justify-start' variant='outline'>
                      <CodeIcon className='w-4 h-4 mr-2' />새 스크립트
                    </Button>
                    <div className='text-sm text-gray-500'>
                      스크립트 기능은 곧 추가될 예정입니다.
                    </div>
                  </div>
                </div>
              </TabsContent>

              <TabsContent value='settings' className='h-full m-0'>
                <div className='p-4'>
                  <h3 className='text-lg font-semibold mb-4'>설정</h3>
                  <div className='space-y-4'>
                    <div>
                      <label className='text-sm font-medium'>엔진 버전</label>
                      <p className='text-sm text-gray-500'>G-Engine v0.1.0</p>
                    </div>
                    <div>
                      <label className='text-sm font-medium'>TypeScript</label>
                      <p className='text-sm text-gray-500'>v5.9.2</p>
                    </div>
                    <div>
                      <label className='text-sm font-medium'>React</label>
                      <p className='text-sm text-gray-500'>v19.1.1</p>
                    </div>
                  </div>
                </div>
              </TabsContent>
            </div>
          </Tabs>
        </div>

        {/* 메인 에디터 영역 */}
        <div className='flex-1 flex flex-col'>
          {/* 선택된 스프라이트 미리보기 */}
          {(selectedSprite || selectedSpriteSheet) && (
            <div className='bg-white border-b border-gray-200 p-4'>
              <h3 className='text-lg font-semibold mb-2'>미리보기</h3>
              <div className='flex items-center space-x-4'>
                <div className='w-16 h-16 bg-gray-100 rounded border flex items-center justify-center'>
                  {selectedSprite && (
                    <img
                      src={selectedSprite.path}
                      alt={selectedSprite.name}
                      className='max-w-full max-h-full object-contain'
                    />
                  )}
                  {selectedSpriteSheet && (
                    <img
                      src={selectedSpriteSheet.path}
                      alt={selectedSpriteSheet.name}
                      className='max-w-full max-h-full object-contain'
                    />
                  )}
                </div>
                <div>
                  <h4 className='font-medium'>
                    {selectedSprite?.name || selectedSpriteSheet?.name}
                  </h4>
                  <p className='text-sm text-gray-500'>
                    {selectedSprite
                      ? `${selectedSprite.width} × ${selectedSprite.height}`
                      : `${selectedSpriteSheet?.tileWidth} × ${selectedSpriteSheet?.tileHeight}`}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* 게임 캔버스 영역 */}
          <div className='flex-1 bg-gray-100 flex items-center justify-center'>
            <Card className='w-96 h-64'>
              <CardHeader>
                <CardTitle>게임 캔버스</CardTitle>
                <CardDescription>게임이 여기에 렌더링됩니다.</CardDescription>
              </CardHeader>
              <CardContent className='flex items-center justify-center h-32'>
                {isRunning ? (
                  <div className='text-center'>
                    <div className='w-8 h-8 bg-green-500 rounded-full animate-pulse mx-auto mb-2'></div>
                    <p className='text-sm text-gray-600'>게임 실행 중...</p>
                  </div>
                ) : (
                  <div className='text-center text-gray-400'>
                    <PlayIcon className='w-12 h-12 mx-auto mb-2' />
                    <p>실행 버튼을 눌러 게임을 시작하세요</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};

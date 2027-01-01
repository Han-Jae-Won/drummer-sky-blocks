# 심사용 실제 플레이 화면 모음: sh tools/judge.sh 폴더
O=$1; mkdir -p $O; rm -f $O/*
node tools/shots.js 390 760 jt; node tools/shots.js 390 760 j1 0 2,4,6,7,8,9,9.3,9.6,10,11,14,18; node tools/shots.js 1280 720 j5 4 5,8,8.3,8.6,9,12; node tools/shots.js 390 760 j7 6 6,8,10,10.3,10.6,11; node tools/shots.js 1280 720 j10 9 5,8,10,10.3,10.6,12; for i in 0 1 2; do node tools/shots.js 390 760 jh$i h$i; done; node tools/flow.js 390 760 jf
python3 - "$O" <<'P'
import sys,glob
from PIL import Image
O=sys.argv[1]; S='shots/'
def sheet(n,fs,c):
    im=[Image.open(S+f+'.png') for f in fs]; w,h=im[0].size; r=-(-len(im)//c); z=Image.new('RGB',(c*(w+8),r*(h+8)),'white')
    for i,a in enumerate(im): z.paste(a,(i%c*(w+8),i//c*(h+8)))
    if z.width>2000: z=z.resize((2000,z.height*2000//z.width))
    z.save(f'{O}/{n}.png')
sheet('1-처음화면과도움말',['jt','jh0','jh1','jh2'],4)
sheet('2-첫전투(2~9초)',['j1-'+t for t in '2 4 6 7 8 9'.split()],3); sheet('3-첫전투(9.3~18초)',['j1-'+t for t in '9.3 9.6 10 11 14 18'.split()],3)
sheet('4-5전투_PC(5~12초)',['j5-'+t for t in '5 8 8.3 8.6 9 12'.split()],2); sheet('5-7전투(6~11초)',['j7-'+t for t in '6 8 10 10.3 10.6 11'.split()],3)
sheet('6-마지막전투_PC',['j10-'+t for t in '5 8 10 10.3 10.6 12'.split()],2)
fl=['jf-'+x for x in ('m0','m1','m2','lost','saved','pause','armor','end','ally')]
import os; fl=[f for f in fl if os.path.exists(S+f+'.png')]; sheet('7-고르기와결과',fl,4)
P
ls $O

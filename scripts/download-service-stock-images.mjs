import {mkdir,readFile,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const assetDir=path.join(root,'assets','images','services');
const assignments=[
 ['pedicure',34930101,'professional-pedicure-session-at-nail-salon','A client receiving a professional pedicure at a nail salon.'],
 ['bridal',14484717,'bride-being-prepared-by-make-up-artists','A bride getting her makeup and hair prepared for her wedding.'],
 ['skin-cleanup',5128223,'woman-getting-a-facial-treatment','A beauty professional giving a woman a facial treatment.'],
 ['nails-pedicure',5619449,'pedicure-in-spa','A beautician providing a relaxing spa pedicure.'],
 ['nails-gel',37869420,'detailed-close-up-of-colorful-nail-art-design','A close-up of colorful nail art on a hand.'],
 ['bridal-trial',17499712,'bride-getting-her-makeup-done-for-the-wedding','A bride having her makeup done before her wedding.'],
 ['bridal-reception',29588093,'woman-receives-professional-makeup-application','A professional makeup artist applying a reception-ready look.'],
 ['bridal-makeup',10954271,'indian-bride-makeup','An Indian bride wearing traditional jewelry and bridal makeup.'],
 ['hd-bridal-makeup',20736188,'portrait-of-bride-in-traditional-clothing-and-with-henna-tattoos','A bride in traditional clothing with detailed bridal makeup.'],
 ['airbrush-makeup',32117490,'professional-makeup-application-in-a-studio-setting','A makeup artist applying a smooth professional makeup look.'],
 ['engagement-makeup',7035185,'a-woman-with-brown-hair-getting-her-makeup-done','A woman getting a polished makeup look for a celebration.'],
 ['party-makeup',7446911,'woman-getting-her-makeup-done','A woman receiving professional party makeup.'],
 ['reception-makeup',6609933,'a-makeup-artist-applying-lipstick-on-a-woman-s-lips','A makeup artist finishing a look with lipstick.'],
 ['normal-basic-makeup',8031804,'a-woman-applying-makeup','A makeup artist applying a natural everyday makeup look.'],
 ['touch-up-makeup',7446910,'an-artist-applying-make-up-on-a-client-s-face','A makeup artist touching up a client’s look.'],
 ['eye-makeup',8558242,'make-up-artist-applying-make-up-to-her-client','A makeup artist applying detailed eye makeup.'],
 ['hairstyling',37472879,'bride-getting-ready-with-elegant-hairdo','An elegant bridal updo being prepared at a salon.'],
 ['saree-draping',33180322,'traditional-indian-wedding-ritual-with-henna-designs','Traditional Indian wedding attire and henna details.'],
 ['pre-bridal-services',4672629,'portrait-photo-of-woman-wearing-facial-mask','A woman enjoying a skincare mask during a pre-bridal routine.'],
 ['facial-and-skincare',5240806,'woman-cleaning-face-with-mask-in-spa-center','A woman receiving a soothing facial treatment at a spa.'],
];

const menuPath=path.join(root,'beauty-menu.json');
const menu=JSON.parse(await readFile(menuPath,'utf8'));
await mkdir(assetDir,{recursive:true});
for(const [id,photoId,slug,alt] of assignments){
 const service=menu.services.find(item=>item.id===id);
 if(!service)throw new Error(`Missing service id: ${id}`);
 const filename=`${id}.jpg`;
 const url=`https://images.pexels.com/photos/${photoId}/pexels-photo-${photoId}.jpeg?auto=compress&cs=tinysrgb&w=1200&h=900&fit=crop`;
 const response=await fetch(url);
 const type=response.headers.get('content-type')||'';
 if(!response.ok||!type.startsWith('image/jpeg'))throw new Error(`Photo ${photoId} download failed (${response.status}; ${type})`);
 const bytes=Buffer.from(await response.arrayBuffer());
 if(bytes.length<15000)throw new Error(`Photo ${photoId} is unexpectedly small (${bytes.length} bytes)`);
 await writeFile(path.join(assetDir,filename),bytes);
 service.image=`/assets/images/services/${filename}`;
 service.imageAlt=alt;
 service.imageCredit=`https://www.pexels.com/photo/${slug}-${photoId}/`;
 menu.servicePhotos[id]=[{url:service.image,alt,source:service.imageCredit}];
 console.log(`${service.name}: ${bytes.length} bytes (${type})`);
}
await writeFile(menuPath,JSON.stringify(menu,null,2)+'\n');
console.log(`Downloaded and assigned ${assignments.length} unique Pexels photos.`);

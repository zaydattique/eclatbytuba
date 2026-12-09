import { ImageResponse } from "next/og";

export const dynamic = "force-static";

// A dedicated raster social preview: no favicon enlargement, remote assets,
// customer information or catalogue claims. Safe for square centre crops.
export function GET() {
  return new ImageResponse(
    <div style={{width:"100%",height:"100%",display:"flex",alignItems:"center",justifyContent:"center",background:"#F9E3E8",position:"relative",color:"#792845"}}>
      <div style={{position:"absolute",inset:24,border:"2px solid #C88CA1",borderRadius:38,display:"flex",background:"#FFF9F3"}}/>
      <div style={{position:"absolute",inset:39,border:"1px solid #EAC5D2",borderRadius:30,display:"flex"}}/>
      <div style={{display:"flex",position:"absolute",left:75,top:110,transform:"rotate(-12deg)"}}>
        <svg width="155" height="300" viewBox="0 0 155 300" fill="none"><rect x="38" y="30" width="80" height="242" rx="24" fill="#E8A6BA" stroke="#963A59" strokeWidth="3"/><rect x="38" y="30" width="80" height="85" rx="20" fill="#F8D9E1" stroke="#963A59" strokeWidth="3"/><path d="M57 150h42M57 164h42" stroke="#963A59" strokeWidth="3" strokeLinecap="round"/><path d="M77 195c-22-22-43 8 0 34 43-26 22-56 0-34Z" fill="#FFF5F0"/></svg>
      </div>
      <div style={{display:"flex",position:"absolute",right:75,bottom:96,transform:"rotate(12deg)"}}>
        <svg width="165" height="240" viewBox="0 0 165 240" fill="none"><rect x="38" y="108" width="89" height="105" rx="12" fill="#F0C1D0" stroke="#963A59" strokeWidth="3"/><rect x="48" y="90" width="69" height="40" rx="5" fill="#D49B77" stroke="#963A59" strokeWidth="3"/><path d="M60 91V46C60 19 104 16 104 43v48Z" fill="#AA4567" stroke="#963A59" strokeWidth="3"/><path d="M82 146c-20-18-38 7 0 30 38-23 20-48 0-30Z" fill="#FFF5F0"/></svg>
      </div>
      <div style={{display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",width:620,height:500}}>
        <svg width="154" height="105" viewBox="0 0 80 60" fill="none"><g stroke="#963A59" strokeWidth="1.7" strokeLinejoin="round"><path d="M31 21C2-2-5 14 7 27c5 6 14 5 24-6Zm7 0C67-2 74 14 62 27c-5 6-14 5-24-6Z" fill="#EFB9CA" transform="translate(5 5)"/><path d="m31 26-13 21-4-9-10 1 22-16m12 3 13 21 4-9 10 1-22-16" fill="#F7D7E2" transform="translate(5 5)"/><rect x="34" y="21" width="11" height="13" rx="4" fill="#FFF5EC"/></g></svg>
        <div style={{display:"flex",fontSize:84,fontWeight:700,letterSpacing:9,marginTop:0}}>ÉCLAT</div>
        <div style={{display:"flex",fontSize:25,letterSpacing:9,marginTop:-6}}>BY TUBA</div>
        <div style={{display:"flex",width:135,height:2,background:"#C88CA1",marginTop:25,marginBottom:25}}/>
        <div style={{display:"flex",fontSize:30,fontWeight:600}}>A little beauty mail</div>
        <div style={{display:"flex",fontSize:23,color:"#65535B",marginTop:12}}>Lip gloss · Makeup deals · Beauty essentials</div>
        <div style={{display:"flex",fontSize:20,marginTop:25,padding:"12px 25px",borderRadius:28,background:"#F8DCE4",fontWeight:600}}>Shop your favourites in Pakistan</div>
      </div>
    </div>,
    {width:1200,height:630,headers:{"Cache-Control":"public, max-age=86400"}}
  );
}

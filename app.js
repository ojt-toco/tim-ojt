var PAGES=["beranda","target","tugas","siswa"];
var ST=["Belum dimulai","Dikerjakan","Selesai"];
var tasks=[
["AG-01","a","Menyusun struktur website","Sitemap dan alur navigasi empat halaman.","Radhin Arya Wijaya",2],
["AG-02","a","Merancang halaman utama","Desain beranda dan narasi tujuan website.","Siswa 02",1],
["AG-03","a","Mendesain halaman profil siswa","Kartu profil dan akses ke CV online.","Siswa 03",1],
["AG-04","a","Review konsistensi antarmuka","Pemeriksaan tipografi, warna, dan responsivitas.","Radhin Arya Wijaya",0],
["GM-01","g","Menyiapkan struktur proyek","Repositori dan struktur halaman website.","Siswa 04",2],
["GM-02","g","Membangun halaman website","Implementasi tampilan dan komponen utama.","Siswa 05",1],
["GM-03","g","Mengintegrasikan data tugas","Menampilkan tugas, status, dan anggota tim.","Siswa 06",1],
["GM-04","g","Menguji navigasi dan tautan CV","Memastikan halaman dan tautan bekerja baik.", "Fachri Alfarizky",0];
]

var studs=[
["a","Radhin Arya Wijaya","UI/UX Designer","Menata alur dan pengalaman pengguna yang sederhana dan bermakna.",["Wireframe","User flow"],"https://radhin-portofolio.netlify.app/"],
["a","Siswa 02","UI Designer","Menyiapkan ide menjadi antarmuka digital yang konsisten dan mudah digunakan.",["UI design","Layout"]],
["a","Elysia Rizq Harahap","Visual Designer","Mengolah detail visual agar setiap halaman terasa jelas dan selaras.",["Typography","Visual design"], "https://cv-elysia-rizq-harahap.netlify.app/"],
["g","Siswa 04","Front-end Developer","Mengubah rancangan antarmuka menjadi halaman web yang responsif.",["HTML & CSS","Responsive"]],
["g","Fadhli Al Fajri","Web Developer","Menyusun komponen dan menghubungkan konten menjadi pengalaman yang utuh.",["JavaScript","Web development"], "https://my-profile-sable-phi.vercel.app/"],
["g","Fachri Alfarizky","Quality Assurance","Memastikan fitur, navigasi, dan tautan berfungsi sesuai kebutuhan.",["Testing","Documentation"]]];

var road=[
["Orientasi & perencanaan","Memahami kebutuhan proyek, membagi peran, dan menyepakati cara kerja.","Fondasi","Brief proyek • Pembagian tim","Hasil: brief proyek, daftar peran, dan aturan kerja tim."],
["Eksplorasi & perancangan","Menyusun alur pengguna, wireframe, dan rancangan antarmuka website.","Perancangan","Sitemap • Wireframe • Desain UI","Hasil: sitemap, wireframe empat halaman, dan desain UI."],
["Pengembangan & kolaborasi","Membangun halaman, mengintegrasikan konten, dan melakukan review bersama.","Implementasi","Halaman website • Dokumentasi","Hasil: halaman website berfungsi dan dokumentasi proses."],
["Pengujian & presentasi","Menguji hasil, menyempurnakan detail, dan mempresentasikan karya akhir.","Penyelesaian","Laporan pengujian • Demo • CV online","Hasil: laporan pengujian, demo, dan enam CV online."]];

var fTask="all",fTeam="all",toastT;
function $(i){return document.getElementById(i)}
function toast(m){var t=$("toast");t.textContent=m;t.classList.add("show");clearTimeout(toastT);toastT=setTimeout(function(){t.classList.remove("show")},2200)}
function esc(s){return s.replace(/&/g,"&amp;")}
function chipsHtml(list,cur,fn){return list.map(function(c){return '<button class="chip'+(c[0]===cur?' on':'')+'" onclick="'+fn+'(\''+c[0]+'\')">'+c[1]+'</button>'}).join("")}
function renderRoad(){
$("road").innerHTML=road.map(function(r,i){return '<button class="step" aria-expanded="false" onclick="this.classList.toggle(\'open\');this.setAttribute(\'aria-expanded\',this.classList.contains(\'open\'))"><span class="n">0'+(i+1)+'</span><span><b style="display:block;font-size:15px">'+esc(r[0])+'</b><span class="mut sm">'+esc(r[1])+'</span></span><span class="r"><span class="pill">'+r[2]+'</span><br>'+r[3]+'</span><span class="d">'+r[4]+'</span></button>'}).join("")}
function renderTasks(){
var c=[0,0,0];tasks.forEach(function(t){c[t[5]]++});
$("stats").innerHTML='<div class="card stat"><b>0'+tasks.length+'</b><span class="mut sm">Total tugas</span></div><div class="card stat"><b style="color:var(--grn)">0'+c[2]+'</b><span class="mut sm">Selesai</span></div><div class="card stat"><b style="color:var(--pri)">0'+c[1]+'</b><span class="mut sm">Dikerjakan</span></div><div class="card stat"><b class="mut">0'+c[0]+'</b><span class="mut sm">Belum dimulai</span></div>';
$("chips").innerHTML=chipsHtml([["all","Semua"],["2","Selesai"],["1","Dikerjakan"],["0","Belum dimulai"]],fTask,"setTask");
["a","g"].forEach(function(k){
var mine=tasks.filter(function(t){return t[1]===k});
var shown=mine.filter(function(t){return fTask==="all"||String(t[5])===fTask});
$("c"+k).textContent="3 siswa / "+mine.length+" tugas / "+mine.filter(function(t){return t[5]===2}).length+" selesai";
$("l"+k).innerHTML=shown.length?shown.map(function(t){var i=tasks.indexOf(t);return '<div class="task"><div class="t"><span>'+t[0]+'</span><button class="st s'+t[5]+'" title="Klik untuk ubah status" onclick="cycle('+i+')">'+ST[t[5]]+'</button></div><h4>'+t[2]+'</h4><p class="mut sm">'+t[3]+'</p><p class="sm mut" style="margin-top:8px;font-size:11px">Penanggung jawab / '+t[4]+'</p></div>'}).join(""):'<p class="mut sm" style="padding:12px">Tidak ada tugas dengan status ini. Pilih filter lain.</p>'})}
function setTask(v){fTask=v;renderTasks()}
function cycle(i){var t=tasks[i];t[5]=(t[5]+1)%3;renderTasks();toast(t[0]+" diubah menjadi "+ST[t[5]])}
function renderStuds(){
$("schips").innerHTML=chipsHtml([["all","Semua tim"],["a","Antigravity"],["g","Gemini"]],fTeam,"setTeam");
$("studs").innerHTML=studs.map(function(s,i){return [s,i]}).filter(function(x){return fTeam==="all"||x[0][0]===fTeam}).map(function(x){var s=x[0],i=x[1];var cvBtn=s[5]?'<a class="btn" href="'+s[5]+'" target="_blank" rel="noopener noreferrer">Lihat CV online ↗</a><p class="sm mut" style="text-align:center;font-size:11px">Portofolio CV online tersedia</p>':'<button class="btn" onclick="toast(\''+s[1]+': tautan CV belum diatur\')">Lihat CV online ↗</button><p class="sm mut" style="text-align:center;font-size:11px">Tautan CV belum ditambahkan</p>';return '<div class="card stu '+s[0]+'"><div class="top"><span class="badge '+s[0]+'">'+(s[0]==="a"?"Antigravity":"Gemini")+'</span>/ 0'+(i+1)+'</div><h3>'+s[1]+'</h3><div class="role">'+s[2]+'</div><p class="mut sm">'+s[3]+'</p><div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:4px">'+s[4].map(function(k){return '<span class="k">'+esc(k)+'</span>'}).join("")+'</div>'+cvBtn+'</div>'}).join("")}
function setTeam(v){fTeam=v;renderStuds()}
function route(){
var h=(location.hash||"").replace("#","");if(PAGES.indexOf(h)<0)h="beranda";
PAGES.forEach(function(p){$("p-"+p).classList.toggle("on",p===h)});
document.querySelectorAll("nav a").forEach(function(a){var on=a.dataset.p===h;a.classList.toggle("on",on);if(on)a.setAttribute("aria-current","page");else a.removeAttribute("aria-current")});
document.title=h.charAt(0).toUpperCase()+h.slice(1)+" • toco.id ";
window.scrollTo(0,0)}
document.addEventListener("click",function(e){var a=e.target.closest("[data-team]");if(a)fTask="all"});
window.addEventListener("hashchange",route);
renderRoad();renderTasks();renderStuds();route();

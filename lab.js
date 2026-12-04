// Velonix Lab (customize.html): the 3D configurator. Loaded as an ES module; three.js resolves through the importmap.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { DecalGeometry } from 'three/addons/geometries/DecalGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

// The key light is a point-sharp sun; on a glassy clearcoat its highlight reaches thousands of times white and
// the bloom pass turns it into a big white square on the roof or glass. Cap those direct-light glints below
// the bloom threshold; environment reflections stay sharp and LEDs still glow.
{
    let chunk = THREE.ShaderChunk.lights_physical_pars_fragment;
    for (const term of [
        'clearcoatSpecularDirect += ccIrradiance * BRDF_GGX_Clearcoat( directLight.direction, geometryViewDir, geometryClearcoatNormal, material );',
        'reflectedLight.directSpecular += irradiance * BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );'
    ]) if (chunk.includes(term)) chunk = chunk.replace(term, term.replace('+= ', '+= min( ').replace(' );', ' ), vec3( 1.6 ) );'));
    THREE.ShaderChunk.lights_physical_pars_fragment = chunk;
}

// ==========================================
// 1. DATA CONFIGURATION
// ==========================================
const carModels = [
    { id: 'spectre', name: 'Velonix Spectre', type: 'car', price: 85000, speed: 90, acc: 95, handling: 85, icon: 'fa-bolt',
      eyebrow: 'Grand Touring Coupé', tagline: 'Twin-turbo, rear-drive, 2+2 seats', hp: 510, zero: 3.9, vmax: 290 },
    { id: 'vortex', name: 'Apex Vortex', type: 'car', price: 250000, speed: 100, acc: 98, handling: 95, icon: 'fa-jet-fighter',
      eyebrow: 'Mid-Engine Hypercar', tagline: 'Carbon tub, scissor doors, active aero', hp: 820, zero: 2.6, vmax: 340 },
    // Special editions: original designs in the spirit of the great sports cars. `spec` is their launch spec
    // (their standard options); anything the buyer has changed is kept when switching to them.
    { id: 'raijin', name: 'Raijin GT-R', type: 'car', price: 125500, speed: 92, acc: 94, handling: 96, icon: 'fa-bolt-lightning', special: true,
      eyebrow: 'Twin-Turbo Street Legend', tagline: 'Wide body, AWD, GT wing, quad round taillights', hp: 640, zero: 2.9, vmax: 315,
      spec: { paint: 'mpurple', roof: 'carbon', wheel: 'mesh', wsize: 's1', wfinish: 'bronze', caliper: 'gold', grille: 'black', aero: 'wing', mirrors: 'carbon', headlights: 'laser', tint: 't2', inlay: 'carbon', ambient: 'purple', exhaust: 'sport' } },
    { id: 'stallion', name: 'Stallion 427', type: 'car', price: 99150, speed: 86, acc: 90, handling: 78, icon: 'fa-horse-head', special: true,
      eyebrow: 'Fastback Muscle Car', tagline: 'Big-block V8, hood scoop, racing stripes', hp: 720, zero: 3.4, vmax: 295,
      spec: { paint: 'orange', livery: 'twinB', wheel: 'double', wsize: 's1', wfinish: 'black', caliper: 'red', trim: 'shadow', grille: 'black', aero: 'lip', mirrors: 'black', tint: 't1', upholstery: 'black', inlay: 'alu', exhaust: 'sport' } },
    { id: 'zenith', name: 'Zenith LM', type: 'car', price: 1810550, speed: 100, acc: 100, handling: 100, icon: 'fa-flag-checkered', special: true,
      eyebrow: 'Le Mans Hypercar', tagline: 'Hybrid V10, shark fin, canopy cockpit', hp: 1050, zero: 2.3, vmax: 365,
      spec: { paint: 'white', roof: 'carbon', livery: 'tri', wheel: 'turbine', wsize: 's1', wfinish: 'gunmetal', caliper: 'purple', disc: 'ceramic', aero: 'wing', mirrors: 'carbon', underglow: 'cyan', headlights: 'laser', tint: 't3', upholstery: 'purple', ambient: 'blue', exhaust: 'sport' } },
    { id: 'kestrel', name: 'Kestrel WRX-R', type: 'car', price: 70150, speed: 84, acc: 95, handling: 99, icon: 'fa-mountain', special: true,
      eyebrow: 'Gravel Rally Hatch', tagline: 'Turbo boxer-4 with anti-lag, light pod, roof scoop, mud flaps', hp: 410, zero: 3.1, vmax: 230,
      spec: { paint: 'blue', livery: 'rally', wheel: 'multi', wsize: 's0', wfinish: 'gold', caliper: 'gold', trim: 'shadow', grille: 'black', aero: 'wing', mirrors: 'black', headlights: 'led', tint: 't1', upholstery: 'black', inlay: 'carbon', ambient: 'blue', exhaust: 'sport' } },
    { id: 'kitsune', name: 'Kitsune 20B', type: 'car', price: 79950, speed: 88, acc: 90, handling: 97, icon: 'fa-fire', special: true,
      eyebrow: 'Rotary Drift Coupe', tagline: 'Twin-rotor screamer, wide arches, ducktail wing', hp: 520, zero: 3.3, vmax: 280,
      spec: { paint: 'red', roof: 'black', livery: 'twinW', wheel: 'star', wsize: 's1', wfinish: 'bicolor', caliper: 'gold', trim: 'shadow', grille: 'black', aero: 'wing', mirrors: 'carbon', underglow: 'red', headlights: 'laser', tint: 't3', upholstery: 'black', inlay: 'carbon', ambient: 'purple', exhaust: 'sport' } },
    { id: 'vesuvio', name: 'Vesuvio V12', type: 'car', price: 299250, speed: 98, acc: 96, handling: 95, icon: 'fa-fire-flame-curved', special: true,
      eyebrow: 'Italian V12 Berlinetta', tagline: 'Front-mid V12 to 9,500 rpm, long bonnet, quad round taillights', hp: 800, zero: 2.9, vmax: 340,
      spec: { paint: 'rred', wheel: 'star', wsize: 's1', wfinish: 'black', caliper: 'gold', trim: 'shadow', grille: 'black', aero: 'lip', mirrors: 'black', headlights: 'laser', tint: 't2', upholstery: 'cognac', inlay: 'carbon', exhaust: 'sport' } },
    { id: 'ostwind', name: 'Ostwind GT', type: 'car', price: 149300, speed: 93, acc: 92, handling: 94, icon: 'fa-wind', special: true,
      eyebrow: 'German Grand Tourer', tagline: 'Hot-V twin-turbo V8, long bonnet, vertical-slat grille', hp: 730, zero: 3.2, vmax: 318,
      spec: { paint: 'mgreen', roof: 'carbon', wheel: 'multi', wsize: 's1', wfinish: 'black', caliper: 'gold', trim: 'shadow', grille: 'black', aero: 'wing', mirrors: 'carbon', headlights: 'laser', tint: 't2', upholstery: 'black', inlay: 'carbon', ambient: 'blue', exhaust: 'sport' } },
    { id: 'falke', name: 'Falke ST6', type: 'car', price: 109250, speed: 90, acc: 89, handling: 92, icon: 'fa-feather-pointed', special: true,
      eyebrow: 'German Sports Saloon', tagline: 'High-rev straight-six, twin-kidney grille, four doors', hp: 620, zero: 3.4, vmax: 305,
      spec: { paint: 'green', roof: 'carbon', wheel: 'double', wsize: 's1', wfinish: 'gunmetal', caliper: 'blue', trim: 'shadow', grille: 'black', aero: 'lip', mirrors: 'carbon', headlights: 'laser', tint: 't1', upholstery: 'cognac', inlay: 'carbon', ambient: 'blue', exhaust: 'sport' } },
    { id: 'basalt', name: 'Basalt 4x4', type: 'car', price: 159700, speed: 70, acc: 72, handling: 80, icon: 'fa-mountain-sun', special: true,
      eyebrow: 'Luxury Off-Roader', tagline: 'Side-exit twin-turbo V8, spare wheel on the tailgate, box body', hp: 585, zero: 4.5, vmax: 220,
      spec: { paint: 'mwhite', wheel: 'star', wsize: 's1', wfinish: 'black', caliper: 'red', trim: 'shadow', grille: 'black', aero: 'none', mirrors: 'black', headlights: 'led', tint: 't3', upholstery: 'cognac', inlay: 'carbon', exhaust: 'sport' } },
    { id: 'behemoth', name: 'Cyberdyne Behemoth', type: 'car', price: 110000, speed: 65, acc: 60, handling: 90, icon: 'fa-truck-monster',
      eyebrow: 'Performance SUV', tagline: 'Five seats, all-wheel drive, 22" wheels', hp: 625, zero: 4.1, vmax: 250 },
    { id: 'hauler', name: 'Cyber Hauler', type: 'truck', price: 150000, speed: 60, acc: 40, handling: 70, icon: 'fa-trailer',
      eyebrow: 'Long-Haul Tractor', tagline: 'Cab-over sleeper, 6x4 drive', hp: 650, zero: 0, vmax: 120 },
    { id: 'titan', name: 'Titan Edge Bike', type: 'bike', price: 45000, speed: 95, acc: 92, handling: 98, icon: 'fa-motorcycle',
      eyebrow: 'Superbike', tagline: '1000cc, carbon wheels, track-tuned', hp: 210, zero: 3.1, vmax: 303 }
];

const engines = [
    { id: 'v8', price: 0, icon: 'fa-fire', boost: 0, hpMul: 1,
      names: { car: '4.4L Twin-Turbo V8', bike: '999cc Inline-Four', truck: '13L Turbo-Diesel I6', bus: '12.8L Turbo-Diesel' },
      desc: 'Proven combustion power with a sport exhaust note.' },
    { id: 'electric', price: 15000, icon: 'fa-bolt', boost: 10, hpMul: 1.18,
      names: { car: 'Ion Drive Dual-Motor', bike: 'Ion Drive Electric', truck: 'Ion Drive Electric', bus: 'Ion Drive Electric' },
      desc: 'Instant torque, silent running, no tailpipes.' },
    { id: 'antimatter', price: 50000, icon: 'fa-atom', boost: 25, hpMul: 1.45,
      names: { car: 'Dark Matter Core', bike: 'Dark Matter Core', truck: 'Dark Matter Core', bus: 'Dark Matter Core' },
      desc: 'Experimental reactor. Glows when the hood is open.' }
];

const FINISHES = {
    solid:      { label: 'Solid',      metalness: 0.0,  roughness: 0.32, clearcoat: 1.0, ccr: 0.03, flake: 0 },
    metallic:   { label: 'Metallic',   metalness: 0.62, roughness: 0.34, clearcoat: 1.0, ccr: 0.02, flake: 0.12 },
    matte:      { label: 'Matte',      metalness: 0.35, roughness: 0.58, clearcoat: 0.0, ccr: 0.6,  flake: 0 },
    chrome:     { label: 'Chrome',     metalness: 1.0,  roughness: 0.08, clearcoat: 1.0, ccr: 0.02, flake: 0 },
    iridescent: { label: 'Iridescent', metalness: 0.85, roughness: 0.22, clearcoat: 1.0, ccr: 0.02, flake: 0.08, iri: 1 }
};

const PAINTS = [
    { id: 'white',  name: 'Glacier White',        hex: '#eceeee', finish: 'solid',      price: 0 },
    { id: 'yellow', name: 'Racing Yellow',        hex: '#f0bd00', finish: 'solid',      price: 1500 },
    { id: 'orange', name: 'Inferno Orange',       hex: '#e2521a', finish: 'solid',      price: 1500 },
    { id: 'rred',   name: 'Racing Red',           hex: '#c8102e', finish: 'solid',      price: 2500 },
    { id: 'black',  name: 'Obsidian Black',       hex: '#08090b', finish: 'metallic',   price: 900 },
    { id: 'grey',   name: 'Shadow Grey',          hex: '#555a5f', finish: 'metallic',   price: 900 },
    { id: 'silver', name: 'Lunar Silver',         hex: '#b4b8bc', finish: 'metallic',   price: 900 },
    { id: 'blue',   name: 'Marina Bay Blue',      hex: '#1a48a0', finish: 'metallic',   price: 0 },
    { id: 'red',    name: 'Ember Red',            hex: '#9c0d18', finish: 'metallic',   price: 1200 },
    { id: 'green',  name: 'Isle Green',           hex: '#17503d', finish: 'metallic',   price: 1500 },
    { id: 'purple', name: 'Velonix Neon Purple',  hex: '#6c17c4', finish: 'metallic',   price: 2000 },
    { id: 'mgrey',  name: 'Matte Graphite',       hex: '#3b3e42', finish: 'matte',      price: 4500 },
    { id: 'mblue',  name: 'Matte Midnight',       hex: '#1a2742', finish: 'matte',      price: 4500 },
    { id: 'mgreen', name: 'Matte Forest Green',   hex: '#2c4a33', finish: 'matte',      price: 4500 },
    { id: 'mwhite', name: 'Matte Pearl',          hex: '#d3d3cd', finish: 'matte',      price: 4500 },
    { id: 'gold',   name: 'Pure Gold',            hex: '#d6a62a', finish: 'chrome',     price: 10000 },
    { id: 'holo',   name: 'Holo Spectrum',        hex: '#a3abc0', finish: 'iridescent', price: 12000 },
    { id: 'mpurple', name: 'Midnight Purple',     hex: '#3b1d5e', finish: 'iridescent', price: 7500 },
    { id: 'custom', name: 'Individual Colour',    hex: '#00d9c8', finish: 'metallic',   price: 6500, custom: true }
];

// Option groups. `types` limits a group to vehicle types; choices may also carry `types`.
const OPTIONS = [
    // --- PAINT TAB
    { id: 'paint', tab: 'paint', title: 'Paintwork', style: 'paint', def: 'blue', types: ['car','bike','truck','bus'], choices: PAINTS },
    { id: 'roof', tab: 'paint', title: 'Roof', style: 'chips', types: ['car'], choices: [
        { id: 'body', name: 'Body Colour', price: 0 },
        { id: 'black', name: 'Gloss Black', price: 900 },
        { id: 'carbon', name: 'Carbon Fibre', price: 4200, stats: { hnd: 1 } },
        { id: 'glass', name: 'Panoramic Glass', price: 2400 } ] },
    { id: 'accent', tab: 'paint', title: 'Accent Colour', style: 'swatch', types: ['truck','bus'], choices: [
        { id: 'graphite', name: 'Graphite', hex: '#2a2c30', price: 0 },
        { id: 'white', name: 'White', hex: '#e8e8e8', price: 0 },
        { id: 'purple', name: 'Neon Purple', hex: '#8f1ff0', price: 800 },
        { id: 'cyan', name: 'Cyber Cyan', hex: '#00c8d8', price: 800 },
        { id: 'orange', name: 'Signal Orange', hex: '#ff6a13', price: 800 } ] },
    { id: 'livery', tab: 'paint', title: 'Livery', style: 'chips', types: ['car','bike'], choices: [
        { id: 'none', name: 'None', price: 0 },
        { id: 'twinW', name: 'Twin Stripes White', price: 1800 },
        { id: 'twinB', name: 'Twin Stripes Black', price: 1800 },
        { id: 'tri', name: 'Velonix Tri-Colour', price: 2600 },
        { id: 'rally', name: 'Rally Works', price: 3200, types: ['car'] } ] },

    // --- WHEELS TAB
    { id: 'wheel', tab: 'wheels', title: 'Wheel Design', style: 'wheel', types: ['car','bike','truck','bus'], choices: [
        { id: 'ystar',   name: 'Y-Spoke 820M',      price: 0,    types: ['car'] },
        { id: 'double',  name: 'Double-Spoke 826M', price: 1900, types: ['car'] },
        { id: 'mesh',    name: 'Forged Cross-Mesh', price: 3600, types: ['car'], stats: { hnd: 2 } },
        { id: 'multi',   name: 'Multi-Spoke 15',    price: 2400, types: ['car'] },
        { id: 'star',    name: 'Monoblock Star',    price: 2900, types: ['car'] },
        { id: 'turbine', name: 'Aero Turbine',      price: 2200, types: ['car'], stats: { spd: 2 } },
        { id: 'aero',    name: 'Aero Disc',         price: 1600, types: ['car'], stats: { spd: 3 } },
        { id: 'bikeY',   name: 'Forged Y-Spoke',    price: 0,    types: ['bike'] },
        { id: 'bikeTri', name: 'Split Tri-Spoke',   price: 1200, types: ['bike'] },
        { id: 'bikeCarbon', name: 'Carbon Five-Spoke', price: 4200, types: ['bike'], stats: { acc: 2, hnd: 3 } },
        { id: 'truckPolish', name: 'Polished Alloy', price: 0,  types: ['truck','bus'] },
        { id: 'truckSteel',  name: 'Painted Steel',  price: 0,  types: ['truck','bus'] },
        { id: 'truckAero',   name: 'Aero Covers',    price: 1800, types: ['truck','bus'], stats: { spd: 2 } } ] },
    { id: 'wsize', tab: 'wheels', title: 'Wheel Size', style: 'chips', types: ['car'], choices: [
        { id: 's0', name: '19"', price: 0, inch: 0 },
        { id: 's1', name: '20"', price: 1800, inch: 1, stats: { hnd: 2 } },
        { id: 's2', name: '21"', price: 3200, inch: 2, stats: { hnd: 3, acc: -1 } } ] },
    { id: 'wfinish', tab: 'wheels', title: 'Wheel Finish', style: 'swatch', types: ['car','bike','truck','bus'], choices: [
        { id: 'silver',  name: 'Reflex Silver',     hex: '#c4c8cc', price: 0 },
        { id: 'black',   name: 'Jet Black',         hex: '#111214', price: 600 },
        { id: 'gunmetal',name: 'Gunmetal Grey',     hex: '#45484d', price: 600 },
        { id: 'bronze',  name: 'Satin Bronze',      hex: '#7d5b30', price: 900 },
        { id: 'gold',    name: 'Rally Gold',        hex: '#c9a23a', price: 900 },
        { id: 'bicolor', name: 'Bicolour Diamond-Cut', hex: 'linear-gradient(135deg,#e9ebee 50%,#121212 50%)', price: 1200 } ] },
    { id: 'caliper', tab: 'wheels', title: 'Brake Calipers', style: 'swatch', types: ['car','bike'], choices: [
        { id: 'grey',   name: 'Titanium Grey',  hex: '#5a5d61', price: 0 },
        { id: 'red',    name: 'Race Red',       hex: '#c41022', price: 700 },
        { id: 'blue',   name: 'Motorsport Blue', hex: '#1d44a8', price: 700 },
        { id: 'gold',   name: 'Gold',           hex: '#caa13a', price: 900 },
        { id: 'purple', name: 'Velonix Purple', hex: '#8f1ff0', price: 900 },
        { id: 'black',  name: 'Black',          hex: '#121214', price: 500 } ] },
    { id: 'disc', tab: 'wheels', title: 'Brake System', style: 'chips', types: ['car'], choices: [
        { id: 'steel', name: 'Drilled Steel', price: 0 },
        { id: 'ceramic', name: 'Carbon-Ceramic', price: 8500, stats: { hnd: 3 } } ] },

    // --- EXTERIOR TAB
    { id: 'trim', tab: 'exterior', title: 'Exterior Trim', style: 'chips', types: ['car','truck','bus'], choices: [
        { id: 'chrome', name: 'Chrome Line', price: 0 },
        { id: 'shadow', name: 'Shadow Line Gloss Black', price: 700 } ] },
    { id: 'grille', tab: 'exterior', title: 'Front Grille', style: 'chips', types: ['car'], choices: [
        { id: 'chrome', name: 'Chrome Frame', price: 0 },
        { id: 'black', name: 'Black Frame', price: 400 },
        { id: 'glow', name: 'Illuminated Glow', price: 1100 } ] },
    { id: 'aero', tab: 'exterior', title: 'Aerodynamics', style: 'cards', types: ['car'], choices: [
        { id: 'none', name: 'Clean', price: 0, icon: 'fa-minus' },
        { id: 'lip', name: 'Carbon Lip Spoiler', price: 1500, icon: 'fa-wind', stats: { hnd: 1 } },
        { id: 'wing', name: 'Carbon GT Wing', price: 6500, icon: 'fa-plane', stats: { hnd: 4, spd: -1 } } ] },
    { id: 'mirrors', tab: 'exterior', title: 'Mirror Caps', style: 'chips', types: ['car'], choices: [
        { id: 'body', name: 'Body Colour', price: 0 },
        { id: 'black', name: 'Gloss Black', price: 300 },
        { id: 'carbon', name: 'Carbon Fibre', price: 1100 } ] },
    { id: 'underglow', tab: 'exterior', title: 'Underglow', style: 'swatch', types: ['car','bike','truck','bus'], choices: [
        { id: 'none', name: 'Off', hex: '#1a1a1e', price: 0 },
        { id: 'purple', name: 'Neon Purple', hex: '#bc13fe', price: 900 },
        { id: 'cyan', name: 'Cyber Cyan', hex: '#00e5ff', price: 900 },
        { id: 'red', name: 'Plasma Red', hex: '#ff1744', price: 900 } ] },
    { id: 'frame', tab: 'exterior', title: 'Frame & Swingarm', style: 'swatch', types: ['bike'], choices: [
        { id: 'alu', name: 'Brushed Aluminium', hex: '#a7abb0', price: 0 },
        { id: 'black', name: 'Satin Black', hex: '#151517', price: 400 },
        { id: 'purple', name: 'Anodised Purple', hex: '#6d1bb8', price: 900 },
        { id: 'red', name: 'Race Red', hex: '#b50f1d', price: 900 } ] },
    { id: 'fork', tab: 'exterior', title: 'Fork Tubes', style: 'swatch', types: ['bike'], choices: [
        { id: 'gold', name: 'Gold Nitride', hex: '#c9a03a', price: 0 },
        { id: 'black', name: 'DLC Black', hex: '#141416', price: 500 },
        { id: 'silver', name: 'Hard Chrome', hex: '#d0d3d6', price: 300 } ] },
    { id: 'stacks', tab: 'exterior', title: 'Exhaust Stacks', style: 'chips', types: ['truck'], choices: [
        { id: 'chrome', name: 'Twin Chrome Stacks', price: 0 },
        { id: 'black', name: 'Blackout Stacks', price: 600 },
        { id: 'none', name: 'Hidden', price: 0 } ] },
    { id: 'lightbar', tab: 'exterior', title: 'Roof Light Bar', style: 'chips', types: ['truck'], choices: [
        { id: 'off', name: 'None', price: 0 },
        { id: 'on', name: 'LED Light Bar', price: 1400 } ] },

    // --- LIGHTS & GLASS TAB
    { id: 'headlights', tab: 'lights', title: 'Headlight Technology', style: 'cards', types: ['car'], choices: [
        { id: 'led', name: 'Adaptive LED', price: 0, icon: 'fa-lightbulb', desc: 'Twin-ring daytime signature' },
        { id: 'laser', name: 'Laser Light', price: 2900, icon: 'fa-bolt', desc: 'Blue accents, 600 m high beam' } ] },
    { id: 'tint', tab: 'lights', title: 'Window Tint', style: 'chips', types: ['car','truck','bus','bike'], choices: [
        { id: 't0', name: 'Clear', price: 0, op: 0.22, col: '#9fb4bf' },
        { id: 't1', name: 'Light 35%', price: 300, op: 0.5, col: '#4b5a62' },
        { id: 't2', name: 'Dark 20%', price: 450, op: 0.72, col: '#1c2328' },
        { id: 't3', name: 'Limo 5%', price: 600, op: 0.9, col: '#07090a' } ] },

    // --- INTERIOR TAB
    { id: 'upholstery', tab: 'interior', title: 'Upholstery', style: 'swatch', types: ['car','truck','bus','bike'], choices: [
        { id: 'black', name: 'Black Merino Leather', hex: '#141416', price: 0 },
        { id: 'cognac', name: 'Cognac Leather', hex: '#8a4520', price: 1900 },
        { id: 'ivory', name: 'Ivory White Leather', hex: '#d8cfbd', price: 1900 },
        { id: 'red', name: 'Sakura Red Leather', hex: '#8e1520', price: 1900 },
        { id: 'purple', name: 'Velonix Purple Alcantara', hex: '#4a1675', price: 2400 } ] },
    { id: 'inlay', tab: 'interior', title: 'Interior Trim', style: 'chips', types: ['car'], choices: [
        { id: 'carbon', name: 'Carbon Fibre', price: 0 },
        { id: 'alu', name: 'Brushed Aluminium', price: 450 },
        { id: 'wood', name: 'Open-Pore Walnut', price: 650 } ] },
    { id: 'ambient', tab: 'interior', title: 'Ambient Lighting', style: 'swatch', types: ['car','truck','bus'], choices: [
        { id: 'off', name: 'Off', hex: '#1a1a1e', price: 0 },
        { id: 'white', name: 'Pure White', hex: '#f2f2ff', price: 350 },
        { id: 'purple', name: 'Neon Purple', hex: '#bc13fe', price: 350 },
        { id: 'blue', name: 'Ice Blue', hex: '#33a8ff', price: 350 },
        { id: 'amber', name: 'Amber', hex: '#ff9a2e', price: 350 } ] },

    // --- PERFORMANCE TAB
    { id: 'engine', tab: 'power', title: 'Power Core', style: 'engine', types: ['car','bike','truck','bus'], choices: engines },
    { id: 'exhaust', tab: 'power', title: 'Exhaust System', style: 'chips', types: ['car','bike'], choices: [
        { id: 'std', name: 'Standard Chrome', price: 0 },
        { id: 'sport', name: 'Titanium Sport', price: 3900, stats: { acc: 1 } },
        { id: 'black', name: 'Black Ceramic', price: 2100 } ] }
];

const TABS = [
    { id: 'model', name: 'Model', icon: 'fa-car-side' },
    { id: 'paint', name: 'Paint', icon: 'fa-palette' },
    { id: 'wheels', name: 'Wheels', icon: 'fa-circle-notch' },
    { id: 'exterior', name: 'Exterior', icon: 'fa-wand-magic-sparkles' },
    { id: 'lights', name: 'Light & Glass', icon: 'fa-lightbulb' },
    { id: 'interior', name: 'Interior', icon: 'fa-couch' },
    { id: 'power', name: 'Power', icon: 'fa-gauge-high' },
    { id: 'summary', name: 'Summary', icon: 'fa-list-check' }
];

let state = { model: carModels[0], sel: {}, custom: { hex: '#00d9c8', finish: 'metallic' }, tab: 'model',
              lights: 'drl', drive: false, rotate: false, env: document.documentElement.dataset.theme === 'light' ? 1 : 0, view: 'front34' };
const SHOWROOM = document.documentElement.classList.contains('showroom');

// ==========================================
// 2. SMALL MATH HELPERS
// ==========================================
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (e0, e1, x) => { const t = clamp((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); };
const spow = (b, e) => Math.sign(b) * Math.pow(Math.abs(b), e);
const P2 = (r, a) => new THREE.Vector2(r * Math.cos(a), r * Math.sin(a));

// Monotone cubic interpolation through [t, value] keys (keeps body profiles smooth without overshoot)
function curve(keys) {
    const n = keys.length, xs = keys.map(k => k[0]), ys = keys.map(k => k[1]);
    const d = [], m = new Array(n).fill(0);
    for (let i = 0; i < n - 1; i++) d.push((ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]));
    m[0] = d[0]; m[n - 1] = d[n - 2];
    for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
    for (let i = 0; i < n - 1; i++) {
        if (d[i] === 0) { m[i] = 0; m[i + 1] = 0; continue; }
        const a = m[i] / d[i], b = m[i + 1] / d[i], s = a * a + b * b;
        if (s > 9) { const t = 3 / Math.sqrt(s); m[i] = t * a * d[i]; m[i + 1] = t * b * d[i]; }
    }
    return t => {
        if (t <= xs[0]) return ys[0];
        if (t >= xs[n - 1]) return ys[n - 1];
        let i = 0; while (t > xs[i + 1]) i++;
        const h = xs[i + 1] - xs[i], s = (t - xs[i]) / h, s2 = s * s, s3 = s2 * s;
        return (2 * s3 - 3 * s2 + 1) * ys[i] + (s3 - 2 * s2 + s) * h * m[i] + (-2 * s3 + 3 * s2) * ys[i + 1] + (s3 - s2) * h * m[i + 1];
    };
}

// Sorted parameter samples: uniform steps plus exact break values and break±gap (for crisp panel gaps)
function sampleList(a, b, n, breaks = [], gap = 0, extra = []) {
    const v = [];
    for (let i = 0; i <= n; i++) v.push(a + (b - a) * i / n);
    for (const br of breaks) { v.push(br); if (gap) v.push(br - gap, br + gap); }
    v.push(...extra);
    const s = v.filter(x => x >= a && x <= b).sort((p, q) => p - q);
    const out = [s[0]];
    for (const x of s) if (x - out[out.length - 1] > 1e-5) out.push(x);
    return out;
}

// ==========================================
// 3. PROCEDURAL TEXTURES
// ==========================================
function canvasTex(w, h, draw, opt = {}) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const ctx = c.getContext('2d'); draw(ctx, w, h);
    const t = new THREE.CanvasTexture(c);
    if (opt.srgb !== false) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    if (opt.repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(opt.repeat[0], opt.repeat[1]); }
    if (opt.mirror) { t.wrapS = THREE.RepeatWrapping; t.repeat.x = -1; t.offset.x = 1; }
    return t;
}

const TEX = {};
function buildTextures() {
    TEX.flake = canvasTex(256, 256, (ctx, w, h) => {
        const img = ctx.createImageData(w, h);
        for (let i = 0; i < w * h; i++) {
            img.data[i * 4] = 128 + (Math.random() - 0.5) * 110;
            img.data[i * 4 + 1] = 128 + (Math.random() - 0.5) * 110;
            img.data[i * 4 + 2] = 255; img.data[i * 4 + 3] = 255;
        }
        ctx.putImageData(img, 0, 0);
    }, { srgb: false, repeat: [9, 9] });

    TEX.carbon = canvasTex(128, 128, (ctx, w, h) => {
        const s = 16;
        for (let y = 0; y < h / s; y++) for (let x = 0; x < w / s; x++) {
            const on = ((x + y) % 4) < 2;
            const g = on ? ctx.createLinearGradient(x * s, y * s, x * s + s, y * s) : ctx.createLinearGradient(x * s, y * s, x * s, y * s + s);
            g.addColorStop(0, on ? '#1a1a1c' : '#101011'); g.addColorStop(0.5, on ? '#3a3a3e' : '#26262a'); g.addColorStop(1, on ? '#1a1a1c' : '#101011');
            ctx.fillStyle = g; ctx.fillRect(x * s, y * s, s, s);
        }
    }, { repeat: [14, 14] });

    TEX.leather = canvasTex(256, 256, (ctx, w, h) => {
        ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, w, h);
        for (let i = 0; i < 2600; i++) {
            const v = 100 + Math.random() * 60;
            ctx.fillStyle = `rgb(${v},${v},${v})`;
            ctx.beginPath(); ctx.arc(Math.random() * w, Math.random() * h, 1 + Math.random() * 2.2, 0, Math.PI * 2); ctx.fill();
        }
    }, { srgb: false, repeat: [6, 6] });

    TEX.brushed = canvasTex(256, 256, (ctx, w, h) => {
        ctx.fillStyle = '#9a9ea3'; ctx.fillRect(0, 0, w, h);
        for (let y = 0; y < h; y++) { const v = 130 + Math.random() * 70; ctx.fillStyle = `rgba(${v},${v},${v + 4},0.5)`; ctx.fillRect(0, y, w, 1); }
    }, { repeat: [3, 3] });

    TEX.wood = canvasTex(256, 256, (ctx, w, h) => {
        ctx.fillStyle = '#3a2416'; ctx.fillRect(0, 0, w, h);
        for (let y = 0; y < h; y += 2) {
            const v = Math.sin(y * 0.09 + Math.sin(y * 0.013) * 4) * 0.5 + 0.5;
            ctx.fillStyle = `rgba(${90 + v * 50},${55 + v * 30},${30 + v * 14},0.65)`; ctx.fillRect(0, y, w, 2);
        }
    }, { repeat: [2, 2] });

    TEX.glowBlob = canvasTex(256, 256, (ctx, w, h) => {
        const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
        g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.45, 'rgba(255,255,255,0.45)'); g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    });

    TEX.shadowBlob = canvasTex(256, 256, (ctx, w, h) => {
        const g = ctx.createRadialGradient(w / 2, h / 2, w * 0.1, w / 2, h / 2, w / 2);
        g.addColorStop(0, 'rgba(0,0,0,0.85)'); g.addColorStop(0.55, 'rgba(0,0,0,0.5)'); g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    });

    TEX.logo = drawLogo(false); TEX.logoM = drawLogo(true);
}

function drawLogo(mirror) {
    return canvasTex(256, 256, (ctx, w) => {
        if (mirror) { ctx.translate(w, 0); ctx.scale(-1, 1); }
        const c = w / 2;
        const g = ctx.createRadialGradient(c, c * 0.8, 10, c, c, c);
        g.addColorStop(0, '#2a2a30'); g.addColorStop(1, '#050506');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(c, c, c - 2, 0, Math.PI * 2); ctx.fill();
        ctx.lineWidth = 14; ctx.strokeStyle = '#c9ccd2'; ctx.beginPath(); ctx.arc(c, c, c - 10, 0, Math.PI * 2); ctx.stroke();
        ctx.lineWidth = 4; ctx.strokeStyle = '#bc13fe'; ctx.beginPath(); ctx.arc(c, c, c - 24, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = '#ffffff'; ctx.beginPath();
        ctx.moveTo(c - 62, c - 50); ctx.lineTo(c - 32, c - 50); ctx.lineTo(c, c + 22); ctx.lineTo(c + 32, c - 50);
        ctx.lineTo(c + 62, c - 50); ctx.lineTo(c + 12, c + 62); ctx.lineTo(c - 12, c + 62); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#bc13fe'; ctx.fillRect(c - 50, c - 70, 100, 8);
    });
}

// Headlight artwork (projected as a decal so it follows the body curvature)
function headlightTex(kind, emissive, mirror, laser) {
    return canvasTex(512, 200, (ctx, w, h) => {
        if (mirror) { ctx.translate(w, 0); ctx.scale(-1, 1); }
        ctx.save();
        ctx.beginPath();
        if (kind === 'hyper') { ctx.moveTo(10, 70); ctx.lineTo(500, 100); ctx.lineTo(480, 140); ctx.lineTo(30, 135); }
        else if (kind === 'suv') { ctx.moveTo(14, 46); ctx.lineTo(490, 64); ctx.lineTo(500, 150); ctx.lineTo(30, 160); }
        else if (kind === 'round') ctx.roundRect(14, 30, 484, 150, 72);
        else { ctx.moveTo(16, 56); ctx.quadraticCurveTo(260, 40, 494, 78); ctx.lineTo(502, 120); ctx.quadraticCurveTo(470, 156, 420, 160); ctx.lineTo(70, 168); ctx.quadraticCurveTo(14, 150, 12, 110); }
        ctx.closePath();
        if (!emissive) {
            const g = ctx.createLinearGradient(0, 40, 0, 170);
            g.addColorStop(0, '#2c3238'); g.addColorStop(1, '#0a0c0e');
            ctx.fillStyle = g; ctx.fill();
            ctx.lineWidth = 3; ctx.strokeStyle = '#6a7078'; ctx.stroke();
        } else { ctx.fillStyle = '#000'; ctx.fill(); }
        ctx.clip();
        const lit = emissive ? '#ffffff' : '#dfe8f0';
        if (kind === 'hyper') {
            ctx.strokeStyle = lit; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(40, 92); ctx.lineTo(470, 112); ctx.stroke();
            for (let i = 0; i < 3; i++) { ctx.fillStyle = emissive ? '#fff' : '#9aa4ae'; ctx.fillRect(150 + i * 90, 118, 60, 10); }
        } else if (kind === 'round') {
            // classic twin round lamps with chrome bezels and a halo ring
            for (const [x, r] of [[120, 62], [330, 56]]) {
                if (!emissive) {
                    const lg = ctx.createRadialGradient(x - r * 0.2, 98, 3, x, 105, r);
                    lg.addColorStop(0, '#ffffff'); lg.addColorStop(0.3, '#9aa6b2'); lg.addColorStop(0.75, '#2a3036'); lg.addColorStop(1, '#0c0e10');
                    ctx.fillStyle = lg; ctx.beginPath(); ctx.arc(x, 105, r, 0, Math.PI * 2); ctx.fill();
                    ctx.lineWidth = 6; ctx.strokeStyle = '#c9ced4'; ctx.stroke();
                }
                ctx.strokeStyle = lit; ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(x, 105, r * 0.72, 0, Math.PI * 2); ctx.stroke();
                if (laser) { ctx.fillStyle = emissive ? '#2a7dff' : '#1f63ff'; ctx.beginPath(); ctx.arc(x, 105, r * 0.22, 0, Math.PI * 2); ctx.fill(); }
            }
            if (!emissive) { ctx.fillStyle = '#ff9a1e'; ctx.fillRect(420, 96, 52, 20); }
        } else {
            const rings = kind === 'suv' ? [[170, 108, 40], [310, 110, 36]] : [[150, 110, 42], [300, 112, 37]];
            for (const [x, y, r] of rings) {
                if (!emissive) {
                    const lg = ctx.createRadialGradient(x, y, 2, x, y, r);
                    lg.addColorStop(0, '#f6fbff'); lg.addColorStop(0.35, '#59636e'); lg.addColorStop(1, '#14181c');
                    ctx.fillStyle = lg; ctx.beginPath(); ctx.arc(x, y, r - 6, 0, Math.PI * 2); ctx.fill();
                }
                ctx.strokeStyle = lit; ctx.lineWidth = 7;
                ctx.beginPath();
                if (kind === 'suv') { ctx.moveTo(x - r, y - 6); ctx.lineTo(x + r, y - 6); }
                else ctx.arc(x, y, r, 0, Math.PI * 2);
                ctx.stroke();
                if (laser) { ctx.fillStyle = emissive ? '#2a7dff' : '#1f63ff'; ctx.fillRect(x - r * 0.75, y + r * 0.45, r * 1.5, 6); }
            }
            ctx.strokeStyle = lit; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(60, 64); ctx.quadraticCurveTo(260, 52, 470, 84); ctx.stroke();
            if (!emissive) { ctx.fillStyle = '#ff9a1e'; ctx.fillRect(400, 128, 70, 8); }
        }
        ctx.restore();
    });
}

function taillightTex(kind, emissive, mirror) {
    return canvasTex(400, 200, (ctx, w, h) => {
        if (mirror) { ctx.translate(w, 0); ctx.scale(-1, 1); }
        ctx.beginPath();
        if (kind === 'hyper') { ctx.moveTo(6, 70); ctx.lineTo(394, 80); ctx.lineTo(394, 120); ctx.lineTo(10, 130); }
        else if (kind === 'quad') { ctx.arc(105, 100, 80, 0, Math.PI * 2); ctx.moveTo(375, 100); ctx.arc(295, 100, 80, 0, Math.PI * 2); }
        else { ctx.moveTo(10, 40); ctx.lineTo(390, 60); ctx.lineTo(392, 150); ctx.lineTo(250, 168); ctx.lineTo(14, 160); }
        ctx.closePath();
        if (!emissive) {
            const g = ctx.createLinearGradient(0, 40, 0, 170);
            g.addColorStop(0, '#3a0508'); g.addColorStop(1, '#120102');
            ctx.fillStyle = g; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#2a2a2e'; ctx.stroke();
        } else { ctx.fillStyle = '#000'; ctx.fill(); }
        ctx.save(); ctx.clip();
        const red = emissive ? '#ff2020' : '#b3121a';
        ctx.strokeStyle = red; ctx.lineCap = 'round';
        if (kind === 'hyper') {
            ctx.lineWidth = 12; ctx.beginPath(); ctx.moveTo(20, 100); ctx.lineTo(380, 102); ctx.stroke();
        } else if (kind === 'quad') {
            // twin round lamps per side: a glowing outer ring and a hot centre
            for (const x of [105, 295]) {
                ctx.lineWidth = 16; ctx.beginPath(); ctx.arc(x, 100, 58, 0, Math.PI * 2); ctx.stroke();
                ctx.fillStyle = red; ctx.beginPath(); ctx.arc(x, 100, 20, 0, Math.PI * 2); ctx.fill();
            }
        } else {
            ctx.lineWidth = 11;
            for (const o of [0, 30]) { ctx.beginPath(); ctx.moveTo(40 + o, 70 + o); ctx.lineTo(350, 84 + o * 0.4); ctx.moveTo(40 + o, 70 + o); ctx.lineTo(44 + o, 150); ctx.stroke(); }
            if (!emissive) { ctx.fillStyle = '#d8d8d8'; ctx.fillRect(250, 130, 90, 14); }
        }
        ctx.restore();
    });
}

function intakeTex(kind) {
    return canvasTex(1024, 256, (ctx, w, h) => {
        const hexFill = () => {
            ctx.fillStyle = '#060606'; ctx.fill();
            ctx.save(); ctx.clip(); ctx.strokeStyle = '#2b2b30'; ctx.lineWidth = 3;
            for (let y = 0; y < h; y += 18) for (let x = (y / 18) % 2 ? 0 : 15; x < w; x += 30) { ctx.beginPath(); ctx.arc(x, y, 8, 0, Math.PI * 2); ctx.stroke(); }
            ctx.restore(); ctx.lineWidth = 4; ctx.strokeStyle = '#1a1a1d'; ctx.stroke();
        };
        if (kind === 'hyper') {
            ctx.beginPath(); ctx.moveTo(40, 40); ctx.lineTo(984, 40); ctx.lineTo(900, 220); ctx.lineTo(124, 220); ctx.closePath(); hexFill();
        } else {
            ctx.beginPath(); ctx.moveTo(330, 80); ctx.lineTo(694, 80); ctx.lineTo(660, 200); ctx.lineTo(364, 200); ctx.closePath(); hexFill();
            ctx.beginPath(); ctx.moveTo(40, 40); ctx.lineTo(250, 70); ctx.lineTo(240, 210); ctx.lineTo(70, 220); ctx.closePath(); hexFill();
            ctx.beginPath(); ctx.moveTo(984, 40); ctx.lineTo(774, 70); ctx.lineTo(784, 210); ctx.lineTo(954, 220); ctx.closePath(); hexFill();
        }
    });
}

function gillTex(mirror) {
    return canvasTex(256, 128, (ctx, w, h) => {
        if (mirror) { ctx.translate(w, 0); ctx.scale(-1, 1); }
        ctx.beginPath(); ctx.moveTo(30, 20); ctx.lineTo(230, 30); ctx.lineTo(200, 110); ctx.lineTo(20, 100); ctx.closePath();
        ctx.fillStyle = '#060607'; ctx.fill();
        ctx.lineWidth = 6; ctx.strokeStyle = '#b8bcc2'; ctx.stroke();
        ctx.save(); ctx.clip(); ctx.strokeStyle = '#2a2a30'; ctx.lineWidth = 7;
        for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(20, 40 + i * 18); ctx.lineTo(230, 46 + i * 18); ctx.stroke(); }
        ctx.restore();
    });
}

function stripeTex(kind) {
    return canvasTex(64, 512, (ctx, w, h) => {
        const band = (y0, y1, c) => { ctx.fillStyle = c; ctx.fillRect(0, y0, w, y1 - y0); };
        if (kind === 'tri') { band(170, 210, '#00d6ff'); band(222, 290, '#7b1fd6'); band(302, 342, '#ff1f5a'); }
        else if (kind === 'rally') { band(150, 176, '#d9b03c'); band(186, 326, '#f2f2f2'); band(336, 362, '#d9b03c'); }
        else {
            const c = kind === 'twinW' ? '#f2f2f2' : '#0b0b0c';
            band(140, 230, c); band(282, 372, c);
            band(124, 132, c); band(380, 388, c);
        }
    });
}

// Instrument cluster behind the wheel: a canvas redrawn from the Lab engine (revs, speed, gear)
function makeCluster(name) {
    const c = document.createElement('canvas'); c.width = 640; c.height = 220;
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    const ctx = c.getContext('2d');
    let last = '';
    function draw(rpmFrac, kph, gear, on) {
        const key = [Math.round(rpmFrac * 200), Math.round(kph), gear, on].join('|');
        if (key === last) return; last = key;
        const w = c.width, h = c.height;
        const bg = ctx.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#0a0b12'); bg.addColorStop(1, '#04050a');
        ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
        // tachometer: a 240-degree arc with a red band past 85%
        const cx = 150, cy = 120, R = 92, a0 = Math.PI * 0.75, span = Math.PI * 1.5, f = Math.min(1.12, rpmFrac);
        ctx.lineCap = 'round';
        ctx.lineWidth = 12; ctx.strokeStyle = '#1b1d2a'; ctx.beginPath(); ctx.arc(cx, cy, R, a0, a0 + span); ctx.stroke();
        ctx.strokeStyle = '#ff2d55'; ctx.beginPath(); ctx.arc(cx, cy, R, a0 + span * 0.85, a0 + span); ctx.stroke();
        if (f > 0.005) {
            const gr = ctx.createLinearGradient(cx - R, 0, cx + R, 0); gr.addColorStop(0, '#6c17c4'); gr.addColorStop(0.7, '#bc13fe'); gr.addColorStop(1, '#ff4fd8');
            ctx.strokeStyle = gr; ctx.shadowColor = '#bc13fe'; ctx.shadowBlur = 14;
            ctx.beginPath(); ctx.arc(cx, cy, R, a0, a0 + span * Math.min(1, f)); ctx.stroke(); ctx.shadowBlur = 0;
        }
        ctx.fillStyle = '#8d90a6'; ctx.font = '600 15px Orbitron, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        for (let i = 0; i <= 8; i++) { const a = a0 + span * i / 8; ctx.fillText(String(i), cx + Math.cos(a) * (R - 26), cy + Math.sin(a) * (R - 26)); }
        const na = a0 + span * Math.min(1.05, f);
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(na) * (R - 8), cy + Math.sin(na) * (R - 8)); ctx.stroke();
        ctx.fillStyle = '#bc13fe'; ctx.beginPath(); ctx.arc(cx, cy, 9, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#c9cbe0'; ctx.font = '600 13px Orbitron, sans-serif'; ctx.fillText('x1000 rpm', cx, cy + 46);
        // speed and gear
        const sp = String(Math.round(kph)); ctx.fillStyle = '#ffffff'; ctx.font = `800 ${sp.length > 3 ? 58 : 76}px Orbitron, sans-serif`; ctx.fillText(sp, 360, 104);
        ctx.fillStyle = '#8d90a6'; ctx.font = '600 18px Orbitron, sans-serif'; ctx.fillText('km/h', 360, 156);
        ctx.fillStyle = gear === 'P' ? '#8d90a6' : '#36c8ff'; ctx.font = '800 54px Orbitron, sans-serif'; ctx.fillText(gear, 540, 96);
        ctx.fillStyle = on ? '#3dff9a' : '#5a5d70'; ctx.font = '700 14px Orbitron, sans-serif'; ctx.fillText(on ? 'READY' : 'ENGINE OFF', 540, 150);
        ctx.fillStyle = '#bc13fe'; ctx.font = '700 15px Orbitron, sans-serif'; ctx.fillText(name.toUpperCase(), 360, 22);
        if (f >= 0.92 && on) { ctx.fillStyle = '#ff2d55'; ctx.shadowColor = '#ff2d55'; ctx.shadowBlur = 16; ctx.font = '800 15px Orbitron, sans-serif'; ctx.fillText('SHIFT', 540, 22); ctx.shadowBlur = 0; }
        tex.needsUpdate = true;
    }
    draw(0, 0, 'P', false);
    return { tex, draw };
}
// Centre screen: navigation with the route ahead and what's playing
function navTex() {
    return canvasTex(512, 300, (ctx, w, h) => {
        ctx.fillStyle = '#070912'; ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = '#151a2c'; ctx.lineWidth = 2;
        for (let i = -4; i < 14; i++) { ctx.beginPath(); ctx.moveTo(i * 48, 40); ctx.lineTo(i * 48 + 160, 250); ctx.stroke(); }
        for (let y = 60; y < 250; y += 44) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y + 30); ctx.stroke(); }
        ctx.strokeStyle = '#2b3350'; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(40, 250); ctx.bezierCurveTo(140, 200, 220, 130, 470, 70); ctx.stroke();
        ctx.strokeStyle = '#bc13fe'; ctx.lineWidth = 6; ctx.shadowColor = '#bc13fe'; ctx.shadowBlur = 10;
        ctx.beginPath(); ctx.moveTo(250, 250); ctx.bezierCurveTo(250, 200, 270, 150, 340, 110); ctx.bezierCurveTo(380, 90, 420, 82, 470, 70); ctx.stroke(); ctx.shadowBlur = 0;
        ctx.fillStyle = '#36c8ff'; ctx.beginPath(); ctx.moveTo(250, 222); ctx.lineTo(262, 252); ctx.lineTo(250, 244); ctx.lineTo(238, 252); ctx.closePath(); ctx.fill();
        ctx.fillStyle = 'rgba(8,10,20,0.9)'; ctx.fillRect(0, 0, w, 38);
        ctx.fillStyle = '#e8e8f0'; ctx.font = '700 17px Orbitron, sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText('VELONIX NAV', 14, 20);
        ctx.textAlign = 'right'; ctx.fillStyle = '#bc13fe'; ctx.fillText('12 km · 9 min', w - 14, 20);
        ctx.fillStyle = 'rgba(8,10,20,0.9)'; ctx.fillRect(0, h - 44, w, 44);
        ctx.fillStyle = '#bc13fe'; ctx.fillRect(14, h - 32, 20, 20);
        ctx.textAlign = 'left'; ctx.fillStyle = '#e8e8f0'; ctx.font = '600 16px Rajdhani, sans-serif'; ctx.fillText('Night Drive  ·  Neon Grid FM', 44, h - 22);
        ctx.fillStyle = '#2b3350'; ctx.fillRect(300, h - 24, 190, 4); ctx.fillStyle = '#bc13fe'; ctx.fillRect(300, h - 24, 70, 4);
    });
}
function screenTex() {
    return canvasTex(1024, 192, (ctx, w, h) => {
        const g = ctx.createLinearGradient(0, 0, w, 0); g.addColorStop(0, '#05060a'); g.addColorStop(1, '#0b0d16');
        ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = '#bc13fe'; ctx.lineWidth = 8;
        ctx.beginPath(); ctx.arc(150, 110, 70, Math.PI * 0.8, Math.PI * 2.05); ctx.stroke();
        ctx.strokeStyle = '#36c8ff'; ctx.beginPath(); ctx.arc(340, 110, 70, Math.PI * 0.95, Math.PI * 2.2); ctx.stroke();
        ctx.fillStyle = '#fff'; ctx.font = '700 46px Orbitron, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('128', 150, 124); ctx.font = '600 22px Rajdhani, sans-serif'; ctx.fillText('km/h', 150, 154);
        ctx.font = '700 40px Orbitron, sans-serif'; ctx.fillText('D', 340, 124);
        ctx.fillStyle = '#121624'; ctx.fillRect(470, 18, 536, 156);
        ctx.strokeStyle = '#2a3b5a'; ctx.lineWidth = 3;
        for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.moveTo(470 + i * 70, 18); ctx.lineTo(500 + i * 60, 174); ctx.stroke(); }
        ctx.strokeStyle = '#bc13fe'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(560, 160); ctx.bezierCurveTo(650, 120, 700, 80, 900, 40); ctx.stroke();
        ctx.fillStyle = '#e8e8f0'; ctx.font = '600 24px Rajdhani, sans-serif'; ctx.textAlign = 'left'; ctx.fillText('VELONIX  NAV  ·  12 km', 490, 50);
    });
}

function textTex(text, opt = {}) {
    return canvasTex(opt.w || 512, opt.h || 128, (ctx, w, h) => {
        if (opt.bg) { ctx.fillStyle = opt.bg; ctx.fillRect(0, 0, w, h); }
        ctx.fillStyle = opt.color || '#fff'; ctx.font = opt.font || `800 ${Math.floor(h * 0.62)}px Orbitron, sans-serif`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        if (opt.glow) { ctx.shadowColor = opt.color; ctx.shadowBlur = 18; }
        ctx.fillText(text, w / 2, h / 2 + 2);
    }, { mirror: opt.mirror });
}

// ==========================================
// 4. MATERIALS
// ==========================================
function phys(o) { return new THREE.MeshPhysicalMaterial(o); }
function std(o) { return new THREE.MeshStandardMaterial(o); }

function applyPaint(mat, paint) {
    const f = FINISHES[paint.finish];
    mat.color.set(paint.hex);
    mat.metalness = f.metalness; mat.roughness = f.roughness;
    mat.clearcoat = f.clearcoat; mat.clearcoatRoughness = f.ccr;
    const wantFlake = f.flake > 0;
    if ((mat.normalMap !== null) !== wantFlake) { mat.normalMap = wantFlake ? TEX.flake : null; mat.needsUpdate = true; }
    mat.normalScale.set(f.flake, f.flake);
    const iri = f.iri || 0;
    if ((mat.iridescence > 0) !== (iri > 0)) mat.needsUpdate = true;
    mat.iridescence = iri; mat.iridescenceIOR = 1.7; mat.iridescenceThicknessRange = [180, 720];
    mat.envMapIntensity = paint.finish === 'matte' ? 0.8 : 1.15;
}

function wheelFinish(id) {
    return {
        silver:   { face: ['#c9cdd1', 1, 0.24], side: ['#b9bdc1', 1, 0.3] },
        black:    { face: ['#0d0e10', 0.55, 0.28], side: ['#0d0e10', 0.55, 0.3] },
        gunmetal: { face: ['#3f4247', 1, 0.3], side: ['#33363a', 1, 0.34] },
        bronze:   { face: ['#7a5a33', 1, 0.3], side: ['#6a4c2a', 1, 0.34] },
        gold:     { face: ['#c9a23a', 1, 0.26], side: ['#a8852c', 1, 0.3] },
        bicolor:  { face: ['#e7e9ec', 1, 0.08], side: ['#0d0e10', 0.5, 0.3] }
    }[id] || { face: ['#c9cdd1', 1, 0.24], side: ['#b9bdc1', 1, 0.3] };
}
function setMat(m, [hex, metal, rough]) { m.color.set(hex); m.metalness = metal; m.roughness = rough; }

function choice(groupId) {
    const g = OPTIONS.find(o => o.id === groupId);
    const id = state.sel[groupId];
    return g.choices.find(c => c.id === id) || g.choices[0];
}
function currentPaint() {
    const p = choice('paint');
    return p.custom ? { ...p, hex: state.custom.hex, finish: state.custom.finish } : p;
}

// ==========================================
// 5. THREE.JS STUDIO
// ==========================================
let renderer, scene, camera, controls, composer, bloomPass, studio = {};
let vehicle = null;
const clock = new THREE.Clock();
const raycaster = new THREE.Raycaster();

const ENVS = [
    { name: 'Studio',   bg: ['#34353b', '#0b0b0d'], fog: '#141417', floor: '#1a1a1e', exposure: 1.0, hemi: 0.25, key: 1.4,
      room: '#18181b', ground: '#09090a', panels: [
        ['#ffffff', 2.6, 0, 9, 0, 16, 3.2, Math.PI / 2, 0], ['#ffffff', 1.6, 0, 9, 5, 16, 1.2, Math.PI / 2, 0], ['#ffffff', 1.6, 0, 9, -5, 16, 1.2, Math.PI / 2, 0],
        ['#ffffff', 2.2, 0, 2.2, 12, 20, 0.8, 0, 0], ['#ffffff', 2.2, 0, 2.2, -12, 20, 0.8, 0, 0],
        ['#dfe6ff', 1.4, 14, 3, 0, 8, 3, 0, Math.PI / 2], ['#fff1e0', 1.2, -14, 3, 0, 8, 3, 0, Math.PI / 2] ] },
    { name: 'Daylight', bg: ['#f0f1f3', '#a4a7ac'], fog: '#b4b6ba', floor: '#c4c6ca', exposure: 0.95, hemi: 0.5, key: 2.2,
      room: '#8c9096', ground: '#5d6064', panels: [
        ['#ffffff', 3.0, 0, 12, 0, 40, 30, Math.PI / 2, 0], ['#ffffff', 1.8, 0, 3, 14, 30, 4, 0, 0], ['#ffffff', 1.8, 0, 3, -14, 30, 4, 0, 0], ['#fff4e0', 3.0, 10, 8, 6, 6, 6, Math.PI / 3, 0] ] },
    { name: 'Neon Night', bg: ['#30104a', '#050208'], fog: '#0e0614', floor: '#120c18', exposure: 0.95, hemi: 0.08, key: 0.5,
      room: '#07040a', ground: '#040205', panels: [
        ['#bc13fe', 3.0, 0, 6, 10, 22, 0.5, 0, 0], ['#00e5ff', 3.0, 0, 6, -10, 22, 0.5, 0, 0], ['#bc13fe', 2.2, 0, 9, 0, 14, 1.2, Math.PI / 2, 0],
        ['#ff2bd6', 2.0, 14, 2, 0, 10, 0.5, 0, Math.PI / 2], ['#00e5ff', 2.0, -14, 2, 0, 10, 0.5, 0, Math.PI / 2] ] }
];

// Reflection environment: a dark car studio lit by long softbox strips (gives the classic showroom paint highlights)
function studioEnvScene(env) {
    const s = new THREE.Scene();
    const basic = (hex, k = 1) => new THREE.MeshBasicMaterial({ color: new THREE.Color(hex).multiplyScalar(k), side: THREE.DoubleSide });
    const room = new THREE.Mesh(new THREE.SphereGeometry(30, 32, 16), basic(env.room));
    s.add(room);
    const floor = new THREE.Mesh(new THREE.CircleGeometry(30, 32), basic(env.ground));
    floor.rotation.x = -Math.PI / 2; floor.position.y = -1; s.add(floor);
    const panel = (w, h, x, y, z, rx, ry, hex, k) => {
        const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), basic(hex, k));
        m.position.set(x, y, z); m.rotation.set(rx, ry, 0); s.add(m);
    };
    for (const [hex, k, x, y, z, w, h, rx, ry] of env.panels) panel(w, h, x, y, z, rx, ry, hex, k);
    return s;
}

function bgTexture(env) {
    return canvasTex(512, 512, (ctx, w, h) => {
        const g = ctx.createRadialGradient(w / 2, h * 0.38, 20, w / 2, h * 0.5, w * 0.75);
        g.addColorStop(0, env.bg[0]); g.addColorStop(1, env.bg[1]);
        ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    });
}

function initThreeJS() {
    const container = document.getElementById('viewport');
    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, SHOWROOM ? 1.25 : 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.localClippingEnabled = true;
    container.appendChild(renderer.domElement);

    scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    studio.envMaps = ENVS.map(e => pmrem.fromScene(studioEnvScene(e), 0.03).texture);
    pmrem.dispose();

    camera = new THREE.PerspectiveCamera(32, container.clientWidth / container.clientHeight, 0.05, 200);
    camera.position.set(7, 2.4, 6);

    controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true; controls.dampingFactor = 0.07;
    controls.enablePan = false;
    controls.minDistance = 2.5; controls.maxDistance = 30;
    controls.maxPolarAngle = Math.PI / 2 - 0.04;
    controls.autoRotateSpeed = 0.8;
    controls.addEventListener('start', () => { camTween = null; });
    if (SHOWROOM) controls.enabled = false;

    // Lights
    studio.hemi = new THREE.HemisphereLight(0xffffff, 0x202024, 0.5);
    scene.add(studio.hemi);
    studio.key = new THREE.DirectionalLight(0xffffff, 2.6);
    studio.key.position.set(4, 10, 5);
    studio.key.castShadow = true;
    studio.key.shadow.mapSize.set(2048, 2048);
    studio.key.shadow.bias = -0.0004; studio.key.shadow.normalBias = 0.02;
    studio.key.shadow.radius = 4;
    scene.add(studio.key);
    const rim = new THREE.DirectionalLight(0xdfe6ff, 0.5); rim.position.set(-6, 4, -5); scene.add(rim);

    // Floor: turntable + shadow catcher + soft contact shadow
    studio.floor = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), std({ color: '#0d0d10', roughness: 0.92, metalness: 0 }));
    studio.floor.rotation.x = -Math.PI / 2; studio.floor.position.y = -0.062; scene.add(studio.floor);
    studio.plateMat = std({ color: '#16161a', roughness: 0.3, metalness: 0.55 });
    studio.plate = new THREE.Mesh(new THREE.CylinderGeometry(5, 5, 0.06, 160), studio.plateMat);
    studio.plate.position.y = -0.03; studio.plate.receiveShadow = true; scene.add(studio.plate);
    scene.fog = new THREE.Fog(0x141417, 12, 40);
    studio.catcher = new THREE.Mesh(new THREE.PlaneGeometry(16, 16), new THREE.ShadowMaterial({ opacity: 0.45 }));
    studio.catcher.rotation.x = -Math.PI / 2; studio.catcher.position.y = 0.002; studio.catcher.receiveShadow = true; scene.add(studio.catcher);
    studio.contact = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: TEX.shadowBlob, transparent: true, depthWrite: false, opacity: 0.85 }));
    studio.contact.rotation.x = -Math.PI / 2; studio.contact.position.y = 0.004; scene.add(studio.contact);

    // Post-processing (bloom makes LEDs glow)
    const size = renderer.getDrawingBufferSize(new THREE.Vector2());
    const rt = new THREE.WebGLRenderTarget(size.x, size.y, { type: THREE.HalfFloatType, samples: 4 });
    composer = new EffectComposer(renderer, rt);
    composer.addPass(new RenderPass(scene, camera));
    bloomPass = new UnrealBloomPass(new THREE.Vector2(container.clientWidth, container.clientHeight), 0.55, 0.35, 3.4);
    composer.addPass(bloomPass);
    composer.addPass(new OutputPass());

    initFX();
    applyEnv();

    new ResizeObserver(() => {
        const w = container.clientWidth, h = container.clientHeight;
        if (!w || !h) return;
        camera.aspect = w / h; camera.updateProjectionMatrix();
        renderer.setSize(w, h); composer.setSize(w, h);
    }).observe(container);

    initPointer();
}

// Shared site theme (same storage key as index.html)
function applyTheme(theme, syncScene) {
    const light = theme === 'light';
    document.documentElement.dataset.theme = light ? 'light' : 'dark';
    try { localStorage.setItem('velonix-theme', light ? 'light' : 'dark'); } catch (e) {}
    document.cookie = 'velonix-theme=' + (light ? 'light' : 'dark') + '; path=/; max-age=31536000; SameSite=Lax';
    const t = $('themeToggle');
    t.setAttribute('aria-pressed', String(light));
    t.title = light ? 'Switch to dark theme' : 'Switch to light theme';
    t.innerHTML = `<span aria-hidden="true">${light ? '☾' : '☼'}</span><span class="theme-label">${light ? 'Dark' : 'Light'}</span>`;
    if (syncScene && scene) { state.env = light ? 1 : 0; applyEnv(); renderToolbar(); }
}

function applyEnv() {
    const e = ENVS[state.env];
    if (scene.background) scene.background.dispose();
    scene.background = bgTexture(e);
    scene.environment = studio.envMaps[state.env];
    studio.floor.material.color.set(e.floor).multiplyScalar(0.8);
    studio.plateMat.color.set(e.floor);
    scene.fog.color.set(e.fog);
    renderer.toneMappingExposure = e.exposure;
    studio.hemi.intensity = e.hemi; studio.key.intensity = e.key;
    fxEnv();
}

// ==========================================
// 6. GEOMETRY HELPERS
// ==========================================
function gridGeometry(pos, uv, nu, nv) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    const idx = [];
    for (let i = 0; i < nu - 1; i++) for (let j = 0; j < nv - 1; j++) {
        const a = i * nv + j, b = (i + 1) * nv + j, c = (i + 1) * nv + j + 1, d = i * nv + j + 1;
        idx.push(a, d, b, d, c, b);
    }
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
}
// Split a grid into patches that share the same vertex attributes (seamless shading across panel splits)
function splitGrid(full, nu, nv, classify) {
    const buckets = {};
    for (let i = 0; i < nu - 1; i++) for (let j = 0; j < nv - 1; j++) {
        const key = classify(i, j);
        if (!key) continue;
        const a = i * nv + j, b = (i + 1) * nv + j, c = (i + 1) * nv + j + 1, d = i * nv + j + 1;
        (buckets[key] = buckets[key] || []).push(a, d, b, d, c, b);
    }
    const out = {};
    for (const k in buckets) {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', full.attributes.position);
        g.setAttribute('normal', full.attributes.normal);
        g.setAttribute('uv', full.attributes.uv);
        g.setIndex(buckets[k]);
        g.computeBoundingSphere(); g.computeBoundingBox();
        out[k] = g;
    }
    return out;
}

function mesh(geo, mat, opt = {}) {
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = opt.shadow !== false;
    if (opt.pos) m.position.set(...opt.pos);
    if (opt.rot) m.rotation.set(...opt.rot);
    if (opt.scale) m.scale.set(...opt.scale);
    return m;
}

function hit(targets, origin, dir) {
    raycaster.set(origin, dir.clone().normalize());
    raycaster.far = 20;
    const r = raycaster.intersectObjects(targets, false)[0];
    if (!r) return null;
    const n = r.face.normal.clone().transformDirection(r.object.matrixWorld);
    return { point: r.point, normal: n, object: r.object };
}

// Project a texture onto curved surfaces. targets: [{mesh, parent}]
function addDecal(targets, point, dir, size, material, opt = {}) {
    const d = new THREE.Object3D();
    d.position.copy(point);
    if (opt.up) d.up.copy(opt.up);
    d.lookAt(point.clone().add(dir));
    const out = [];
    for (const t of targets) {
        t.mesh.updateMatrixWorld(true);
        let g = new DecalGeometry(t.mesh, point, d.rotation, size);
        if (!g.attributes.position.count) { g.dispose(); continue; }
        if (opt.minDot !== undefined) g = filterByNormal(g, dir, opt.minDot);
        t.parent.updateMatrixWorld(true);
        g.applyMatrix4(t.parent.matrixWorld.clone().invert());
        const m = new THREE.Mesh(g, material);
        m.renderOrder = 3;
        t.parent.add(m); out.push(m);
    }
    return out;
}
function filterByNormal(g, dir, minDot) {
    const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
    const P = [], N = [], U = [], v = new THREE.Vector3(), dn = dir.clone().normalize();
    for (let i = 0; i < p.count; i += 3) {
        v.set(0, 0, 0);
        for (let k = 0; k < 3; k++) v.x += n.getX(i + k), v.y += n.getY(i + k), v.z += n.getZ(i + k);
        if (v.normalize().dot(dn) < minDot) continue;
        for (let k = 0; k < 3; k++) {
            P.push(p.getX(i + k), p.getY(i + k), p.getZ(i + k));
            N.push(n.getX(i + k), n.getY(i + k), n.getZ(i + k));
            U.push(uv.getX(i + k), uv.getY(i + k));
        }
    }
    const o = new THREE.BufferGeometry();
    o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    o.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    o.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
    g.dispose();
    return o;
}
function decalMat(map, opt = {}) {
    return phys({
        map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
        roughness: opt.rough ?? 0.12, metalness: opt.metal ?? 0.1, clearcoat: opt.cc ?? 1, clearcoatRoughness: 0.05,
        emissiveMap: opt.emissiveMap || null, emissive: opt.emissiveMap ? new THREE.Color(opt.emissive || '#ffffff') : new THREE.Color(0),
        emissiveIntensity: 0
    });
}

function roundedRectShape(w, h, r, taper = 0) {
    const s = new THREE.Shape(), x = -w / 2, y = -h / 2, t = taper;
    s.moveTo(x + r + t, y);
    s.lineTo(x + w - r - t, y); s.quadraticCurveTo(x + w - t, y, x + w - t * 0.5, y + r);
    s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
    s.lineTo(x + t * 0.5, y + r); s.quadraticCurveTo(x + t, y, x + r + t, y);
    return s;
}

// ==========================================
// 7. WHEELS
// ==========================================
const WHEEL_SPOKES = {
    // each returns an array of { shape, layer } in the wheel face plane (radius r0 hub -> r1 rim)
    ystar(r0, r1) {
        const out = [], n = 5;
        for (let k = 0; k < n; k++) {
            const a0 = k * Math.PI * 2 / n + Math.PI / 2;
            const rs = r0 + (r1 - r0) * 0.38, rv = rs + 0.035, spread = 0.2, hb = 0.0135;
            const ac = (r, s) => a0 + s * spread * Math.pow(clamp((r - rs) / (r1 - rs), 0, 1), 0.75);
            const pts = [];
            pts.push(P2(r0, a0 - 0.024 / r0));
            for (let i = 0; i <= 8; i++) { const r = rs + (r1 - rs) * i / 8; pts.push(P2(r, ac(r, -1) - (i ? hb : 0.019) / r)); }
            for (let i = 8; i >= 0; i--) { const r = rv + (r1 - rv) * i / 8; pts.push(P2(r, ac(r, -1) + hb / r)); }
            pts.push(P2(rv - 0.008, a0));
            for (let i = 0; i <= 8; i++) { const r = rv + (r1 - rv) * i / 8; pts.push(P2(r, ac(r, 1) - hb / r)); }
            for (let i = 8; i >= 0; i--) { const r = rs + (r1 - rs) * i / 8; pts.push(P2(r, ac(r, 1) + (i ? hb : 0.019) / r)); }
            pts.push(P2(r0, a0 + 0.024 / r0));
            out.push({ shape: new THREE.Shape(pts) });
        }
        return out;
    },
    double(r0, r1) {
        const out = [], n = 5;
        for (let k = 0; k < n; k++) {
            const a0 = k * Math.PI * 2 / n + Math.PI / 2;
            for (const s of [-1, 1]) out.push({ shape: strip(r0, r1, r => a0 + s * lerp(0.006, 0.03, (r - r0) / (r1 - r0)) / r * 2.2, r => lerp(0.013, 0.011, (r - r0) / (r1 - r0))) });
        }
        return out;
    },
    multi(r0, r1) {
        const out = [], n = 15;
        for (let k = 0; k < n; k++) { const a0 = k * Math.PI * 2 / n; out.push({ shape: strip(r0, r1, () => a0, r => lerp(0.0095, 0.0075, (r - r0) / (r1 - r0))) }); }
        return out;
    },
    turbine(r0, r1) {
        const out = [], n = 16;
        for (let k = 0; k < n; k++) { const a0 = k * Math.PI * 2 / n; out.push({ shape: strip(r0, r1, r => a0 + 0.55 * Math.pow((r - r0) / (r1 - r0), 1.3), r => lerp(0.009, 0.02, (r - r0) / (r1 - r0))) }); }
        return out;
    },
    mesh(r0, r1) {
        const out = [], n = 10;
        for (let k = 0; k < n; k++) {
            const a0 = k * Math.PI * 2 / n;
            for (const s of [-1, 1]) out.push({ shape: strip(r0, r1, r => a0 + s * 0.36 * (r - r0) / (r1 - r0), () => 0.0072), layer: s > 0 ? 1 : 0 });
        }
        return out;
    },
    star(r0, r1) {
        const out = [], n = 5;
        for (let k = 0; k < n; k++) {
            const a0 = k * Math.PI * 2 / n + Math.PI / 2;
            const s = strip(r0, r1, () => a0, r => lerp(0.045, 0.034, (r - r0) / (r1 - r0)));
            const hole = new THREE.Path(), rm0 = r0 + (r1 - r0) * 0.3, rm1 = r1 - 0.03;
            const hp = [];
            for (let i = 0; i <= 6; i++) { const r = lerp(rm0, rm1, i / 6); hp.push(P2(r, a0 - lerp(0.016, 0.014, i / 6) / r)); }
            for (let i = 6; i >= 0; i--) { const r = lerp(rm0, rm1, i / 6); hp.push(P2(r, a0 + lerp(0.016, 0.014, i / 6) / r)); }
            hole.setFromPoints(hp); s.holes.push(hole);
            out.push({ shape: s });
        }
        return out;
    },
    aero(r0, r1) {
        const s = new THREE.Shape(); s.absarc(0, 0, r1, 0, Math.PI * 2, false);
        const h0 = new THREE.Path(); h0.absarc(0, 0, r0, 0, Math.PI * 2, true); s.holes.push(h0);
        for (let k = 0; k < 5; k++) {
            const a0 = k * Math.PI * 2 / 5, hp = [];
            const rm0 = r0 + (r1 - r0) * 0.25, rm1 = r1 - 0.03;
            for (let i = 0; i <= 6; i++) { const r = lerp(rm0, rm1, i / 6); hp.push(P2(r, a0 + 0.12 * i / 6 - 0.09)); }
            for (let i = 6; i >= 0; i--) { const r = lerp(rm0, rm1, i / 6); hp.push(P2(r, a0 + 0.12 * i / 6 + 0.09)); }
            const h = new THREE.Path(); h.setFromPoints(hp); s.holes.push(h);
        }
        return [{ shape: s }];
    }
};
WHEEL_SPOKES.bikeY = (r0, r1) => WHEEL_SPOKES.ystar(r0, r1);
WHEEL_SPOKES.bikeTri = (r0, r1) => {
    const out = [];
    for (let k = 0; k < 3; k++) {
        const a0 = k * Math.PI * 2 / 3;
        for (const s of [-1, 1]) out.push({ shape: strip(r0, r1, r => a0 + s * 0.08 * Math.pow((r - r0) / (r1 - r0), 0.7) + 0.25 * (r - r0) / (r1 - r0), () => 0.011) });
    }
    return out;
};
WHEEL_SPOKES.bikeCarbon = (r0, r1) => {
    const out = [];
    for (let k = 0; k < 5; k++) { const a0 = k * Math.PI * 2 / 5; out.push({ shape: strip(r0, r1, r => a0 + 0.12 * (r - r0) / (r1 - r0), r => lerp(0.026, 0.018, (r - r0) / (r1 - r0))) }); }
    return out;
};
WHEEL_SPOKES.truckPolish = (r0, r1) => {
    const s = new THREE.Shape(); s.absarc(0, 0, r1, 0, Math.PI * 2, false);
    const h0 = new THREE.Path(); h0.absarc(0, 0, r0, 0, Math.PI * 2, true); s.holes.push(h0);
    for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5; const c = P2((r0 + r1) / 2 + 0.01, a); const h = new THREE.Path(); h.absellipse(c.x, c.y, 0.028, 0.028, 0, Math.PI * 2, true); s.holes.push(h); }
    return [{ shape: s }];
};
WHEEL_SPOKES.truckSteel = WHEEL_SPOKES.truckPolish;
WHEEL_SPOKES.truckAero = (r0, r1) => { const s = new THREE.Shape(); s.absarc(0, 0, r1, 0, Math.PI * 2, false); return [{ shape: s }]; };

function strip(r0, r1, angleAt, halfWidthAt) {
    const L = [], R = [], n = 10;
    for (let i = 0; i <= n; i++) {
        const r = lerp(r0, r1, i / n), a = angleAt(r), hw = halfWidthAt(r) / r;
        L.push(P2(r, a - hw)); R.push(P2(r, a + hw));
    }
    return new THREE.Shape([...L, ...R.reverse()]);
}

function wheelSVG(design) {
    const fn = WHEEL_SPOKES[design]; if (!fn) return '';
    const r0 = 0.07, r1 = 0.24, sc = 100 / (r1 * 2.6);
    let d = '';
    for (const { shape } of fn(r0, r1)) {
        const pts = shape.getPoints(12);
        d += 'M' + pts.map(p => `${(p.x * sc).toFixed(1)},${(-p.y * sc).toFixed(1)}`).join('L') + 'Z';
        for (const h of shape.holes) d += 'M' + h.getPoints(12).map(p => `${(p.x * sc).toFixed(1)},${(-p.y * sc).toFixed(1)}`).join('L') + 'Z';
    }
    return `<svg viewBox="-50 -50 100 100"><circle r="47" fill="#151518" stroke="#3a3a42" stroke-width="5"/><circle r="${(r1 * sc).toFixed(1)}" fill="#08080a" stroke="#9a9ea5" stroke-width="2"/><path d="${d}" fill="#c9ccd2" fill-rule="evenodd"/><circle r="${(r0 * sc).toFixed(1)}" fill="#9a9ea5"/><circle r="4" fill="#bc13fe"/></svg>`;
}

function tireTexture(mirror, text) {
    return canvasTex(2048, 256, (ctx, w, h) => {
        if (mirror) { ctx.translate(w, 0); ctx.scale(-1, 1); }
        ctx.fillStyle = '#1b1b1d'; ctx.fillRect(0, 0, w, h);
        // tread band (middle of profile)
        ctx.fillStyle = '#141415'; ctx.fillRect(0, h * 0.36, w, h * 0.28);
        ctx.fillStyle = '#060606';
        for (const f of [0.40, 0.47, 0.53, 0.60]) ctx.fillRect(0, h * f, w, 3);
        for (let x = 0; x < w; x += 22) { ctx.fillRect(x, h * 0.36, 3, h * 0.04); ctx.fillRect(x + 11, h * 0.6, 3, h * 0.04); }
        // sidewall lettering on the outer face
        if (text) {
            ctx.save(); ctx.fillStyle = '#3a3a3e'; ctx.font = '700 30px Orbitron, sans-serif'; ctx.textBaseline = 'middle';
            for (let k = 0; k < 2; k++) {
                ctx.save(); ctx.translate(k * w / 2 + 120, h * 0.83); ctx.scale(1, -1);
                ctx.fillText(text, 0, 0); ctx.restore();
            }
            ctx.restore();
        }
    });
}

// Build one wheel assembly. Local frame: x forward, y up, axle along +z (outer face at +z).
function buildWheel(spec, mats, mirror) {
    const { R, rimR, W, design } = spec;
    const hw = W / 2;
    const spin = new THREE.Group(), fixed = new THREE.Group();

    // --- Tyre (lathe profile resampled by arc length so texture bands are predictable)
    const prof = [];
    const sh = Math.min(spec.round ? hw * 0.95 : 0.03, (R - rimR) * 0.5);
    prof.push([rimR + 0.004, -hw * 0.84]);
    for (let i = 0; i <= 8; i++) { const t = i / 8; prof.push([lerp(rimR + 0.012, R - sh, t), -hw * (0.9 + 0.08 * Math.sin(Math.PI * t))]); }
    for (let i = 1; i <= 8; i++) { const a = (i / 8) * Math.PI / 2; prof.push([R - sh + sh * Math.sin(a), -(hw - sh) - sh * Math.cos(a)]); }
    for (let i = 7; i >= 0; i--) { const a = (i / 8) * Math.PI / 2; prof.push([R - sh + sh * Math.sin(a), (hw - sh) + sh * Math.cos(a)]); }
    for (let i = 8; i >= 0; i--) { const t = i / 8; prof.push([lerp(rimR + 0.012, R - sh, t), hw * (0.9 + 0.08 * Math.sin(Math.PI * t))]); }
    prof.push([rimR + 0.004, hw * 0.84]);
    const tirePts = resample(prof, 72).map(p => new THREE.Vector2(p[0], p[1]));
    const tireGeo = new THREE.LatheGeometry(tirePts, spec.seg || 96);
    tireGeo.rotateX(Math.PI / 2);
    spin.add(mesh(tireGeo, mirror ? mats.tireL : mats.tireR));

    // --- Rim barrel + lip
    const rimProf = [[rimR - 0.012, -hw * 0.86], [rimR - 0.012, hw * 0.62], [rimR - 0.004, hw * 0.74], [rimR + 0.011, hw * 0.8], [rimR + 0.014, hw * 0.86], [rimR + 0.006, hw * 0.9], [rimR - 0.012, hw * 0.88], [rimR - 0.03, hw * 0.82]];
    const rimGeo = new THREE.LatheGeometry(rimProf.map(p => new THREE.Vector2(p[0], p[1])), spec.seg || 96);
    rimGeo.rotateX(Math.PI / 2);
    spin.add(mesh(rimGeo, mats.rimSide));
    const barrelIn = new THREE.Mesh(new THREE.CylinderGeometry(rimR - 0.013, rimR - 0.013, W * 0.8, 48, 1, true), mats.dark);
    barrelIn.rotation.x = Math.PI / 2; spin.add(barrelIn);

    // --- Spokes / face
    const faceZ = hw * 0.8, hubR = spec.hubR || 0.075, depth = spec.spokeDepth || 0.03, concave = spec.concave ?? 0.045;
    const parts = WHEEL_SPOKES[design](hubR * 0.95, rimR - 0.006);
    const byLayer = {};
    for (const p of parts) (byLayer[p.layer || 0] = byLayer[p.layer || 0] || []).push(p.shape);
    for (const layer in byLayer) {
        const g = new THREE.ExtrudeGeometry(byLayer[layer], { depth, bevelEnabled: true, bevelThickness: 0.005, bevelSize: 0.004, bevelSegments: 2, curveSegments: 10 });
        const pa = g.attributes.position;
        for (let i = 0; i < pa.count; i++) {
            const r = Math.hypot(pa.getX(i), pa.getY(i));
            const t = clamp((r - hubR) / (rimR - hubR), 0, 1);
            pa.setZ(i, pa.getZ(i) + faceZ - depth - concave * Math.pow(1 - t, 1.6) + layer * 0.004);
        }
        g.computeVertexNormals();
        const spokeMesh = new THREE.Mesh(g, [design === 'bikeCarbon' ? mats.carbon : mats.rimFace, design === 'bikeCarbon' ? mats.carbon : mats.rimSide]);
        spokeMesh.castShadow = true;
        spin.add(spokeMesh);
    }
    // hub, lug bolts, centre cap
    const hubZ = faceZ - concave - 0.004;
    spin.add(mesh(new THREE.CylinderGeometry(hubR, hubR * 1.05, 0.03, 40).rotateX(Math.PI / 2), mats.rimSide, { pos: [0, 0, hubZ - 0.012] }));
    const lugs = spec.lugs ?? 5;
    for (let k = 0; k < lugs; k++) {
        const a = k * Math.PI * 2 / lugs;
        spin.add(mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.022, 6).rotateX(Math.PI / 2), mats.chrome, { pos: [Math.cos(a) * hubR * 0.62, Math.sin(a) * hubR * 0.62, hubZ + 0.008], shadow: false }));
    }
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(hubR * 0.42, hubR * 0.44, 0.012, 40).rotateX(Math.PI / 2), [mats.chrome, mirror ? mats.logoL : mats.logoR, mats.chrome]);
    cap.position.z = hubZ + 0.012; cap.rotation.z = 0; spin.add(cap);

    // --- Brake discs (spin) + calipers (fixed)
    if (spec.brake !== false) {
        const dR = spec.discR || rimR * 0.76, dIn = dR * (spec.discInner || 0.5);
        const ds = new THREE.Shape(); ds.absarc(0, 0, dR, 0, Math.PI * 2, false);
        const dh = new THREE.Path(); dh.absarc(0, 0, dIn, 0, Math.PI * 2, true); ds.holes.push(dh);
        if (spec.drilled !== false) {
            for (let ring = 0; ring < 3; ring++) for (let k = 0; k < 14; k++) {
                const a = k * Math.PI * 2 / 14 + ring * 0.15, r = lerp(dIn + 0.03, dR - 0.018, ring / 2);
                const h = new THREE.Path(); h.absarc(Math.cos(a) * r, Math.sin(a) * r, 0.0045, 0, Math.PI * 2, true); ds.holes.push(h);
            }
        }
        const thick = spec.discThick || 0.026;
        const discBase = new THREE.ExtrudeGeometry(ds, { depth: thick, bevelEnabled: false, curveSegments: 24 });
        const ca = spec.caliperAngle ?? 2.45, span = spec.caliperSpan || 0.82;
        const ci = dR - (spec.caliperDepth || 0.062), co = dR + 0.022;
        const cs = new THREE.Shape();
        cs.absarc(0, 0, co, ca - span / 2, ca + span / 2, false);
        cs.absarc(0, 0, ci, ca + span / 2, ca - span / 2, true);
        const cw = spec.caliperW || 0.07;
        const cBase = new THREE.ExtrudeGeometry(cs, { depth: cw, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.008, bevelSegments: 3, curveSegments: 16 });
        for (const dz of (spec.discZ || [-0.03])) {
            spin.add(mesh(discBase.clone().translate(0, 0, dz), mats.disc));
            if (spec.hat !== false) spin.add(mesh(new THREE.CylinderGeometry(dIn + 0.01, dIn + 0.01, 0.05, 32, 1, false).rotateX(Math.PI / 2), mats.discHat, { pos: [0, 0, dz + 0.025] }));
            fixed.add(mesh(cBase.clone().translate(0, 0, dz + thick / 2 - cw / 2), mats.caliper));
            const lbl = new THREE.Mesh(new THREE.PlaneGeometry(cw * 1.2, cw * 0.34), mats.caliperText);
            const rm = (ci + co) / 2;
            lbl.position.set(Math.cos(ca) * rm, Math.sin(ca) * rm, dz + thick / 2 + cw / 2 + 0.0105);
            lbl.rotation.z = ca - Math.PI / 2;
            if (mirror) lbl.scale.x = -1;
            fixed.add(lbl);
        }
        discBase.dispose(); cBase.dispose();
    }
    return { spin, fixed };
}

function resample(pts, n) {
    const d = [0];
    for (let i = 1; i < pts.length; i++) d.push(d[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const L = d[d.length - 1], out = [];
    let j = 0;
    for (let k = 0; k < n; k++) {
        const s = L * k / (n - 1);
        while (j < d.length - 2 && d[j + 1] < s) j++;
        const t = (s - d[j]) / (d[j + 1] - d[j] || 1);
        out.push([lerp(pts[j][0], pts[j + 1][0], t), lerp(pts[j][1], pts[j + 1][1], t)]);
    }
    return out;
}

const TIRE_TEXT = { car: 'VELONIX  SPORT  CONTACT   275/35 ZR20', bike: 'VELONIX  SUPERSPORT   200/55 ZR17', truck: 'VELONIX  LONGHAUL   315/80 R22.5', bus: 'VELONIX  COACH   295/80 R22.5' };
function makeWheelMats(V) {
    const m = {
        tireR: std({ map: tireTexture(false, TIRE_TEXT[V.type]), roughness: 0.86, metalness: 0, side: THREE.DoubleSide }),
        tireL: std({ map: tireTexture(true, TIRE_TEXT[V.type]), roughness: 0.86, metalness: 0, side: THREE.DoubleSide }),
        rimFace: phys({ color: '#c9cdd1', metalness: 1, roughness: 0.24, clearcoat: 0.6, clearcoatRoughness: 0.1 }),
        rimSide: phys({ color: '#b9bdc1', metalness: 1, roughness: 0.3, side: THREE.DoubleSide }),
        disc: std({ color: '#8a8d92', metalness: 0.85, roughness: 0.38 }),
        discHat: std({ color: '#5a5d62', metalness: 0.8, roughness: 0.4 }),
        caliper: phys({ color: '#5a5d61', metalness: 0.2, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.08 }),
        caliperText: new THREE.MeshBasicMaterial({ map: textTex('VELONIX', { w: 512, h: 128 }), transparent: true, polygonOffset: true, polygonOffsetFactor: -2 }),
        chrome: V.mats.chrome, dark: V.mats.dark, carbon: V.mats.carbon,
        logoR: std({ map: TEX.logo, metalness: 0.4, roughness: 0.3 }),
        logoL: std({ map: TEX.logoM, metalness: 0.4, roughness: 0.3 })
    };
    return m;
}

function applyWheelMats(V) {
    const wm = V.wheelMats, f = wheelFinish(state.sel.wfinish);
    setMat(wm.rimFace, f.face); setMat(wm.rimSide, f.side);
    const wid = state.sel.wheel;
    if (wid === 'truckSteel') { setMat(wm.rimFace, ['#d8d8d8', 0.3, 0.45]); setMat(wm.rimSide, ['#cfcfcf', 0.3, 0.45]); applyFinishTint(wm, f); }
    const cal = choice('caliper');
    if (cal && cal.hex) wm.caliper.color.set(cal.hex);
    const cer = state.sel.disc === 'ceramic';
    wm.disc.color.set(cer ? '#3a3633' : '#8a8d92'); wm.disc.roughness = cer ? 0.7 : 0.38; wm.disc.metalness = cer ? 0.2 : 0.85;
}
function applyFinishTint(wm, f) { if (state.sel.wfinish !== 'silver') { setMat(wm.rimFace, f.face); setMat(wm.rimSide, f.side); } }

// Wheel slots hold the assemblies: slot -> steer -> mirror -> {spin, fixed}
function addWheelSlot(V, x, y, z, front, side, extra = {}) {
    const slot = new THREE.Group(); slot.position.set(x, y, z);
    const steer = new THREE.Group(); slot.add(steer);
    const mir = new THREE.Group(); mir.scale.z = side; steer.add(mir);
    (extra.parent || V.group).add(slot);
    V.wheelSlots.push({ slot, steer, mir, front, side, ...extra });
}

function rebuildWheels(V) {
    for (const s of V.wheelSlots) {
        for (const c of [...s.mir.children]) { s.mir.remove(c); disposeTree(c, true); }
        s.spinGroup = null;
    }
    const cache = {};
    for (const s of V.wheelSlots) {
        const spec = V.wheelSpec(s);
        const key = JSON.stringify(spec) + s.side;
        const w = cache[key] || (cache[key] = buildWheel(spec, V.wheelMats, s.side < 0));
        const spin = w.spin.clone(), fixed = w.fixed.clone();
        s.mir.add(spin); s.mir.add(fixed);
        s.spinGroup = spin; s.radius = spec.R;
    }
}

function disposeTree(obj, keepMats) {
    obj.traverse(o => {
        if (o.geometry) o.geometry.dispose();
        if (!keepMats && o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => m.dispose());
    });
}

// ==========================================
// 8. VEHICLE BASE
// ==========================================
function newVehicle(type) {
    const V = { type, group: new THREE.Group(), parts: {}, wheelSlots: [], lightsHead: [], lightsTail: [], spots: [], clickables: [], extras: {} };
    V.mats = {
        paint: phys({ color: '#eeeeee', metalness: 0.6, roughness: 0.34, clearcoat: 1, clearcoatRoughness: 0.03, normalMap: TEX.flake, normalScale: new THREE.Vector2(0.12, 0.12) }),
        accent: phys({ color: '#2a2c30', metalness: 0.5, roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.05 }),
        // Back-face skins share the paint's geometry: offset them behind it so folds (wheel-arch lips) never z-fight
        inner: std({ color: '#0b0b0c', roughness: 0.9, side: THREE.BackSide, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 4 }),
        gap: std({ color: '#050505', roughness: 0.9 }),
        black: phys({ color: '#050506', metalness: 0.2, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.03 }),
        plastic: std({ color: '#111113', roughness: 0.7, metalness: 0.05 }),
        dark: std({ color: '#0a0a0b', roughness: 0.8, side: THREE.DoubleSide }),
        chrome: std({ color: '#e8eaee', metalness: 1, roughness: 0.06 }),
        trim: std({ color: '#e8eaee', metalness: 1, roughness: 0.08 }),
        carbon: phys({ map: TEX.carbon, metalness: 0.35, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.04 }),
        glass: phys({ color: '#1c2328', metalness: 0, roughness: 0.03, transparent: true, opacity: 0.72, envMapIntensity: 0.9, depthWrite: false, side: THREE.DoubleSide }),
        mirrorGlass: std({ color: '#cfd6dc', metalness: 1, roughness: 0.02 }),
        leather: std({ color: '#141416', roughness: 0.62, bumpMap: TEX.leather, bumpScale: 0.6 }),
        leatherDark: std({ color: '#0c0c0d', roughness: 0.75, bumpMap: TEX.leather, bumpScale: 0.8 }),
        doorCard: std({ color: '#141416', roughness: 0.7, side: THREE.BackSide, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 4 }),
        headliner: std({ color: '#1b1b1e', roughness: 0.95, side: THREE.BackSide, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 4 }),
        carpet: std({ color: '#0e0e10', roughness: 1 }),
        inlay: phys({ map: TEX.carbon, metalness: 0.35, roughness: 0.3, clearcoat: 1 }),
        ambient: new THREE.MeshBasicMaterial({ color: '#000000' }),
        screen: new THREE.MeshBasicMaterial({ map: screenTex() }),
        engine: std({ color: '#2a2b2e', metalness: 0.8, roughness: 0.4 }),
        engineCover: phys({ color: '#141416', metalness: 0.4, roughness: 0.3, clearcoat: 1, emissive: '#000000' }),
        core: new THREE.MeshBasicMaterial({ color: '#bc13fe' }),
        exhaust: std({ color: '#d9dbe0', metalness: 1, roughness: 0.15 }),
        rubber: std({ color: '#0d0d0e', roughness: 0.9 }),
        underglow: new THREE.MeshBasicMaterial({ map: TEX.glowBlob, color: '#000000', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })
    };
    V.mats.carbon.map = TEX.carbon;
    V.wheelMats = makeWheelMats(V);
    return V;
}

function addPart(V, name, pivotPos, axis, angle, opt = {}) {
    const pivot = new THREE.Group(); pivot.position.copy(pivotPos);
    V.group.add(pivot);
    V.parts[name] = { pivot, axis, angle, cur: 0, target: 0, kind: opt.kind || 'rot', slide: opt.slide, group: opt.group || name, base: pivotPos.clone() };
    return pivot;
}
function attach(pivot, m) { m.position.sub(pivot.position); pivot.add(m); return m; }

function addUnderglow(V, len, wid) {
    const g = new THREE.Mesh(new THREE.PlaneGeometry(len, wid), V.mats.underglow);
    g.rotation.x = -Math.PI / 2; g.position.y = 0.012; g.renderOrder = 1;
    V.group.add(g); V.extras.underglow = g;
}

// ==========================================
// 9. CAR BUILDER (coupé / hypercar / SUV share one parametric body)
// ==========================================
const CAR_PRESETS = {
    spectre: {
        kind: 'coupe', L: 4.79, W: 1.9, wheelbase: 2.86, frontOH: 0.86, track: 1.6, tireR: 0.35, tireW: 0.265, rimInch: 19,
        plan:   [[0,0.80],[0.04,0.93],[0.10,0.975],[0.19,1.0],[0.30,0.985],[0.45,0.962],[0.62,0.985],[0.76,1.0],[0.88,0.98],[0.96,0.92],[1,0.84]],
        top:    [[0,0.6],[0.04,0.68],[0.18,0.8],[0.31,0.93],[0.45,0.97],[0.80,1.0],[0.93,0.98],[1,0.92]],
        bottom: [[0,0.3],[0.04,0.21],[0.12,0.15],[0.5,0.135],[0.86,0.15],[0.95,0.26],[1,0.42]],
        nTop: 4.4, nBot: 5, rF: 0.22, rR: 0.15, belt: 0.88, flare: [0.025, 0.05], endH: 0.4,
        cab: [0.31, 0.475, 0.575, 0.81], roof: [[0.31,1.24],[0.475,1.355],[0.52,1.37],[0.575,1.36],[0.70,1.29],[0.81,1.16]],
        wsCurve: 1.6, rearCurve: 1.45, tumble: 0.40, rc: 0.07, crown: 0.035,
        doors: [{ x0: 1.02, x1: -0.30 }], doorType: 'swing',
        side: [{ x0: 0.96, x1: -0.25, kind: 'glass', door: 0 }, { x0: -0.25, x1: -0.33, kind: 'pillar' }, { x0: -0.33, x1: -0.9, kind: 'glass' }],
        thSill: -0.42, hoodU0: 0.075, trunkU1: 0.965, hoodInset: 0.07,
        grille: { y: 0.465, z: 0.145, w: 0.25, h: 0.165 }, head: { y: 0.585, z: 0.56, w: 0.46, h: 0.16, kind: 'coupe' },
        tail: { y: 0.86, z: 0.6, w: 0.42, h: 0.17, kind: 'coupe' }, intake: { y: 0.3, w: 1.55, h: 0.36, kind: 'coupe' },
        exhaust: { y: 0.3, zs: [0.36, 0.5], r: 0.045 }, mirrorX: 0.84, gill: true,
        seats: { front: -0.12, rear: -0.82, rearScale: 0.9 }, engine: 'front', antenna: true
    },
    vortex: {
        kind: 'hyper', L: 4.6, W: 2.04, wheelbase: 2.7, frontOH: 0.95, track: 1.72, tireR: 0.345, tireW: 0.29, rimInch: 20,
        plan:   [[0,0.72],[0.05,0.90],[0.14,0.98],[0.22,1.0],[0.36,0.94],[0.52,0.92],[0.68,0.99],[0.80,1.0],[0.93,0.97],[1,0.88]],
        top:    [[0,0.43],[0.06,0.55],[0.2,0.69],[0.28,0.77],[0.4,0.86],[0.55,0.92],[0.8,0.97],[0.95,0.95],[1,0.88]],
        bottom: [[0,0.2],[0.05,0.13],[0.5,0.11],[0.9,0.13],[1,0.32]],
        nTop: 2.9, nBot: 4.8, rF: 0.2, rR: 0.12, belt: 0.8, flare: [0.03, 0.06],
        cab: [0.265, 0.43, 0.52, 0.71], roof: [[0.265,0.98],[0.43,1.115],[0.48,1.13],[0.52,1.12],[0.6,1.07],[0.71,0.98]],
        wsCurve: 1.35, rearCurve: 1.4, tumble: 0.55, rc: 0.08, crown: 0.03,
        doors: [{ x0: 1.06, x1: -0.22 }], doorType: 'scissor',
        side: [{ x0: 1.08, x1: -0.06, kind: 'glass', door: 0 }, { x0: -0.06, x1: -0.14, kind: 'pillar' }, { x0: -0.14, x1: -0.5, kind: 'glass' }],
        thSill: -0.38, hoodU0: 0.06, trunkU1: 0.97, hoodInset: 0.06, engineCoverGlass: true,
        grille: null, head: { y: 0.505, z: 0.66, w: 0.5, h: 0.12, kind: 'hyper' },
        tail: { y: 0.83, z: 0.55, w: 0.62, h: 0.11, kind: 'hyper' }, intake: { y: 0.27, w: 1.8, h: 0.3, kind: 'hyper' },
        exhaust: { y: 0.46, zs: [0.1], r: 0.055, center: true }, mirrorX: 0.92, gill: false,
        seats: { front: -0.2, rear: null, frontScale: 0.86 }, engine: 'mid', antenna: false
    },
    // JDM street legend: long nose, upright cabin, wide-body arches, quad round taillights, GT wing as standard
    raijin: {
        kind: 'coupe', badge: 'RAIJIN', L: 4.7, W: 1.95, wheelbase: 2.72, frontOH: 0.92, track: 1.64, tireR: 0.35, tireW: 0.285, rimInch: 19,
        plan:   [[0,0.82],[0.04,0.94],[0.11,0.99],[0.19,1.0],[0.31,0.97],[0.45,0.95],[0.62,0.98],[0.76,1.0],[0.89,0.99],[0.97,0.95],[1,0.88]],
        top:    [[0,0.64],[0.04,0.73],[0.16,0.83],[0.33,0.92],[0.47,0.95],[0.8,0.99],[0.93,0.98],[1,0.93]],
        bottom: [[0,0.29],[0.04,0.19],[0.12,0.15],[0.5,0.14],[0.86,0.15],[0.95,0.25],[1,0.39]],
        nTop: 4.9, nBot: 5.2, rF: 0.17, rR: 0.12, belt: 0.88, flare: [0.055, 0.075], endH: 0.38,
        cab: [0.335, 0.47, 0.66, 0.85], roof: [[0.335,1.16],[0.47,1.33],[0.53,1.345],[0.66,1.315],[0.76,1.21],[0.85,1.05]],
        wsCurve: 1.5, rearCurve: 1.25, tumble: 0.42, rc: 0.06, crown: 0.03,
        doors: [{ x0: 0.84, x1: -0.44 }], doorType: 'swing',
        side: [{ x0: 0.8, x1: -0.38, kind: 'glass', door: 0 }, { x0: -0.38, x1: -0.47, kind: 'pillar' }, { x0: -0.47, x1: -1.05, kind: 'glass' }],
        thSill: -0.42, hoodU0: 0.07, trunkU1: 0.965, hoodInset: 0.07,
        grille: { y: 0.46, z: 0, w: 0.62, h: 0.13, single: true }, head: { y: 0.6, z: 0.6, w: 0.5, h: 0.14, kind: 'hyper' },
        tail: { y: 0.84, z: 0.6, w: 0.4, h: 0.2, kind: 'quad' }, intake: { y: 0.3, w: 1.62, h: 0.32, kind: 'hyper' },
        exhaust: { y: 0.28, zs: [0.5, 0.62], r: 0.052 }, mirrorX: 0.72, gill: true,
        seats: { front: -0.16, rear: -0.86, rearScale: 0.86 }, engine: 'front', antenna: true
    },
    // American muscle fastback: blunt nose, flat high hood with a scoop, long doors, sloping roof to a short deck
    stallion: {
        kind: 'coupe', badge: 'STALLION', L: 4.82, W: 1.96, wheelbase: 2.76, frontOH: 0.88, track: 1.64, tireR: 0.36, tireW: 0.29, rimInch: 20,
        plan:   [[0,0.88],[0.03,0.96],[0.1,0.99],[0.2,1.0],[0.42,0.97],[0.62,0.99],[0.78,1.0],[0.92,0.99],[0.98,0.96],[1,0.92]],
        top:    [[0,0.8],[0.03,0.87],[0.1,0.9],[0.3,0.93],[0.45,0.96],[0.8,1.0],[0.94,1.0],[1,0.97]],
        bottom: [[0,0.32],[0.04,0.2],[0.12,0.16],[0.5,0.15],[0.86,0.17],[0.95,0.26],[1,0.42]],
        nTop: 5.6, nBot: 6, rF: 0.13, rR: 0.1, belt: 0.9, flare: [0.03, 0.065], endH: 0.3,
        scoop: { u: 0.17, w: 0.42, l: 0.5, h: 0.065 },
        cab: [0.4, 0.52, 0.64, 0.88], roof: [[0.4,1.17],[0.52,1.325],[0.57,1.34],[0.64,1.32],[0.76,1.21],[0.88,1.065]],
        wsCurve: 1.5, rearCurve: 1.0, tumble: 0.36, rc: 0.06, crown: 0.028,
        doors: [{ x0: 0.55, x1: -0.78 }], doorType: 'swing',
        side: [{ x0: 0.5, x1: -0.66, kind: 'glass', door: 0 }, { x0: -0.66, x1: -0.75, kind: 'pillar' }, { x0: -0.75, x1: -1.3, kind: 'glass' }],
        thSill: -0.42, hoodU0: 0.035, trunkU1: 0.97, hoodInset: 0.07,
        grille: { y: 0.6, z: 0, w: 0.9, h: 0.2, single: true }, head: { y: 0.64, z: 0.7, w: 0.36, h: 0.16, kind: 'round' },
        tail: { y: 0.86, z: 0.58, w: 0.5, h: 0.14, kind: 'coupe' }, intake: { y: 0.33, w: 1.5, h: 0.26, kind: 'coupe' },
        exhaust: { y: 0.27, zs: [0.62, 0.74], r: 0.05 }, mirrorX: 0.42, gill: false,
        seats: { front: -0.26, rear: -0.96, rearScale: 0.85 }, engine: 'front', antenna: false
    },
    // Le Mans prototype: canopy cockpit set far forward, long tail with a shark fin, ground-hugging nose
    zenith: {
        kind: 'hyper', badge: 'ZENITH LM', L: 4.95, W: 2.06, wheelbase: 2.92, frontOH: 1.02, track: 1.76, tireR: 0.35, tireW: 0.31, rimInch: 20,
        plan:   [[0,0.74],[0.06,0.92],[0.15,0.99],[0.22,1.0],[0.37,0.9],[0.54,0.9],[0.7,0.99],[0.82,1.0],[0.94,0.98],[1,0.93]],
        top:    [[0,0.36],[0.06,0.48],[0.2,0.63],[0.3,0.72],[0.45,0.81],[0.6,0.87],[0.8,0.91],[0.95,0.9],[1,0.85]],
        bottom: [[0,0.17],[0.05,0.11],[0.5,0.1],[0.9,0.12],[1,0.28]],
        nTop: 2.7, nBot: 4.8, rF: 0.22, rR: 0.1, belt: 0.78, flare: [0.03, 0.07],
        fin: true,
        cab: [0.25, 0.41, 0.55, 0.75], roof: [[0.25,0.9],[0.41,1.07],[0.47,1.09],[0.55,1.075],[0.65,1.0],[0.75,0.9]],
        wsCurve: 1.3, rearCurve: 1.5, tumble: 0.6, rc: 0.09, crown: 0.03,
        doors: [{ x0: 1.22, x1: -0.16 }], doorType: 'scissor',
        side: [{ x0: 1.24, x1: -0.08, kind: 'glass', door: 0 }, { x0: -0.08, x1: -0.16, kind: 'pillar' }, { x0: -0.16, x1: -0.6, kind: 'glass' }],
        thSill: -0.36, hoodU0: 0.05, trunkU1: 0.975, hoodInset: 0.06, engineCoverGlass: true,
        grille: null, head: { y: 0.43, z: 0.72, w: 0.44, h: 0.1, kind: 'hyper' },
        tail: { y: 0.78, z: 0.52, w: 0.72, h: 0.09, kind: 'hyper' }, intake: { y: 0.24, w: 1.85, h: 0.28, kind: 'hyper' },
        exhaust: { y: 0.5, zs: [0.12], r: 0.06, center: true }, mirrorX: 1.02, gill: false,
        seats: { front: 0.1, rear: null, frontScale: 0.8 }, engine: 'mid', antenna: false
    },
    // Gravel rally hatch: tall upright cabin, short overhangs, box arches, raised ride, bonnet scoop
    kestrel: {
        kind: 'coupe', badge: 'KESTREL', L: 4.42, W: 1.9, wheelbase: 2.64, frontOH: 0.9, track: 1.62, tireR: 0.345, tireW: 0.25, rimInch: 18,
        plan:   [[0,0.84],[0.04,0.95],[0.1,0.99],[0.18,1.0],[0.3,0.96],[0.45,0.955],[0.62,0.97],[0.76,1.0],[0.9,0.99],[0.97,0.95],[1,0.9]],
        top:    [[0,0.7],[0.04,0.8],[0.16,0.9],[0.3,0.99],[0.45,1.02],[0.8,1.04],[0.95,1.03],[1,0.98]],
        bottom: [[0,0.38],[0.04,0.28],[0.12,0.22],[0.5,0.21],[0.86,0.22],[0.95,0.3],[1,0.46]],
        nTop: 4.6, nBot: 5, rF: 0.18, rR: 0.08, belt: 0.88, flare: [0.06, 0.07], endH: 0.36,
        scoop: { u: 0.13, w: 0.4, l: 0.34, h: 0.06 }, rally: true,
        cab: [0.3, 0.45, 0.84, 0.97], roof: [[0.3,1.12],[0.45,1.4],[0.6,1.43],[0.84,1.41],[0.97,1.16]],
        wsCurve: 1.5, rearCurve: 1.1, tumble: 0.36, rc: 0.07, crown: 0.035,
        doors: [{ x0: 0.84, x1: -0.2 }, { x0: -0.24, x1: -0.92 }], doorType: 'swing',
        side: [{ x0: 0.82, x1: -0.16, kind: 'glass', door: 0 }, { x0: -0.16, x1: -0.27, kind: 'pillar' }, { x0: -0.27, x1: -0.9, kind: 'glass', door: 1 }, { x0: -0.9, x1: -1.0, kind: 'pillar' }, { x0: -1.0, x1: -1.62, kind: 'glass' }],
        thSill: -0.44, hoodU0: 0.06, trunkU1: 1.0, hoodInset: 0.07, hatch: true, tailgateTheta: 0.05,
        grille: { y: 0.55, z: 0, w: 0.66, h: 0.16, single: true }, head: { y: 0.66, z: 0.6, w: 0.42, h: 0.15, kind: 'coupe' },
        tail: { y: 0.93, z: 0.62, w: 0.32, h: 0.2, kind: 'coupe' }, intake: { y: 0.36, w: 1.55, h: 0.3, kind: 'coupe' },
        exhaust: { y: 0.34, zs: [0.56], r: 0.065 }, mirrorX: 0.8, gill: false,
        seats: { front: -0.08, rear: -0.86, rearScale: 0.9 }, engine: 'front', antenna: true
    },
    // Rotary drift coupe: low nose, bubble cabin set back, big flared arches, short tail
    kitsune: {
        kind: 'coupe', badge: 'KITSUNE', L: 4.32, W: 1.92, wheelbase: 2.43, frontOH: 0.86, track: 1.62, tireR: 0.335, tireW: 0.28, rimInch: 18,
        plan:   [[0,0.8],[0.05,0.94],[0.12,0.99],[0.2,1.0],[0.33,0.95],[0.47,0.94],[0.62,0.97],[0.76,1.0],[0.9,0.99],[0.97,0.94],[1,0.87]],
        top:    [[0,0.5],[0.04,0.6],[0.16,0.72],[0.3,0.83],[0.45,0.9],[0.8,0.96],[0.93,0.95],[1,0.9]],
        bottom: [[0,0.27],[0.04,0.17],[0.12,0.13],[0.5,0.12],[0.86,0.13],[0.95,0.23],[1,0.37]],
        nTop: 3.6, nBot: 5, rF: 0.25, rR: 0.15, belt: 0.85, flare: [0.06, 0.08], endH: 0.42,
        cab: [0.33, 0.48, 0.62, 0.86], roof: [[0.33,1.02],[0.48,1.2],[0.53,1.215],[0.62,1.19],[0.74,1.08],[0.86,0.97]],
        wsCurve: 1.5, rearCurve: 1.5, tumble: 0.45, rc: 0.08, crown: 0.035,
        doors: [{ x0: 0.76, x1: -0.5 }], doorType: 'swing',
        side: [{ x0: 0.72, x1: -0.42, kind: 'glass', door: 0 }, { x0: -0.42, x1: -0.5, kind: 'pillar' }, { x0: -0.5, x1: -0.95, kind: 'glass' }],
        thSill: -0.42, hoodU0: 0.07, trunkU1: 0.965, hoodInset: 0.07,
        grille: null, head: { y: 0.47, z: 0.62, w: 0.42, h: 0.1, kind: 'hyper' },
        tail: { y: 0.84, z: 0.6, w: 0.5, h: 0.1, kind: 'hyper' }, intake: { y: 0.26, w: 1.5, h: 0.32, kind: 'hyper' },
        exhaust: { y: 0.27, zs: [0.12], r: 0.055, center: true }, mirrorX: 0.66, gill: true,
        seats: { front: -0.2, rear: null, frontScale: 0.95 }, engine: 'front', antenna: false
    },
    // Italian V12 berlinetta: long low bonnet, cabin pushed back, fastback to a short tail, quad round lamps
    vesuvio: {
        kind: 'coupe', badge: 'VESUVIO', L: 4.66, W: 1.97, wheelbase: 2.72, frontOH: 1.0, track: 1.68, tireR: 0.35, tireW: 0.29, rimInch: 20,
        plan:   [[0,0.78],[0.05,0.93],[0.12,0.99],[0.2,1.0],[0.34,0.95],[0.5,0.93],[0.66,0.98],[0.78,1.0],[0.92,0.98],[1,0.9]],
        top:    [[0,0.5],[0.05,0.6],[0.18,0.72],[0.32,0.82],[0.45,0.88],[0.75,0.94],[0.92,0.93],[1,0.88]],
        bottom: [[0,0.22],[0.05,0.14],[0.5,0.12],[0.9,0.14],[1,0.32]],
        nTop: 3.4, nBot: 4.8, rF: 0.22, rR: 0.12, belt: 0.82, flare: [0.04, 0.07], endH: 0.42,
        cab: [0.38, 0.52, 0.64, 0.88], roof: [[0.38,0.98],[0.52,1.18],[0.57,1.2],[0.64,1.18],[0.76,1.07],[0.88,0.95]],
        wsCurve: 1.4, rearCurve: 1.5, tumble: 0.5, rc: 0.08, crown: 0.03,
        doors: [{ x0: 0.6, x1: -0.66 }], doorType: 'swing',
        side: [{ x0: 0.56, x1: -0.55, kind: 'glass', door: 0 }, { x0: -0.55, x1: -0.63, kind: 'pillar' }, { x0: -0.63, x1: -1.05, kind: 'glass' }],
        thSill: -0.4, hoodU0: 0.06, trunkU1: 0.97, hoodInset: 0.07,
        grille: { y: 0.36, z: 0, w: 0.9, h: 0.13, single: true }, head: { y: 0.47, z: 0.64, w: 0.46, h: 0.11, kind: 'hyper' },
        tail: { y: 0.8, z: 0.55, w: 0.42, h: 0.2, kind: 'quad' }, intake: { y: 0.24, w: 1.7, h: 0.26, kind: 'hyper' },
        exhaust: { y: 0.3, zs: [0.42, 0.55], r: 0.05 }, mirrorX: 0.52, gill: true,
        seats: { front: -0.3, rear: null, frontScale: 0.95 }, engine: 'front', antenna: false
    },
    // German grand tourer: very long bonnet, cabin far back over the rear axle, tall vertical-slat grille
    ostwind: {
        kind: 'coupe', badge: 'OSTWIND GT', L: 4.55, W: 1.94, wheelbase: 2.63, frontOH: 0.95, track: 1.66, tireR: 0.35, tireW: 0.285, rimInch: 20,
        plan:   [[0,0.8],[0.04,0.93],[0.11,0.99],[0.2,1.0],[0.34,0.96],[0.5,0.94],[0.66,0.98],[0.78,1.0],[0.92,0.98],[1,0.9]],
        top:    [[0,0.58],[0.04,0.68],[0.16,0.79],[0.3,0.88],[0.45,0.92],[0.78,0.97],[0.93,0.97],[1,0.92]],
        bottom: [[0,0.27],[0.04,0.17],[0.12,0.14],[0.5,0.13],[0.86,0.14],[0.95,0.24],[1,0.4]],
        nTop: 3.8, nBot: 5, rF: 0.2, rR: 0.16, belt: 0.86, flare: [0.035, 0.06], endH: 0.42,
        cab: [0.42, 0.56, 0.68, 0.9], roof: [[0.42,1.02],[0.56,1.24],[0.6,1.255],[0.68,1.23],[0.8,1.1],[0.9,0.99]],
        wsCurve: 1.45, rearCurve: 1.5, tumble: 0.45, rc: 0.08, crown: 0.03,
        doors: [{ x0: 0.42, x1: -0.66 }], doorType: 'swing',
        side: [{ x0: 0.38, x1: -0.6, kind: 'glass', door: 0 }, { x0: -0.6, x1: -0.68, kind: 'pillar' }, { x0: -0.68, x1: -1.1, kind: 'glass' }],
        thSill: -0.42, hoodU0: 0.06, trunkU1: 0.97, hoodInset: 0.07,
        grille: { y: 0.42, z: 0, w: 0.58, h: 0.26, single: true }, head: { y: 0.56, z: 0.62, w: 0.44, h: 0.13, kind: 'coupe' },
        tail: { y: 0.86, z: 0.55, w: 0.5, h: 0.08, kind: 'hyper' }, intake: { y: 0.26, w: 1.6, h: 0.3, kind: 'hyper' },
        exhaust: { y: 0.29, zs: [0.36, 0.48], r: 0.05 }, mirrorX: 0.36, gill: true,
        seats: { front: -0.34, rear: null, frontScale: 0.95 }, engine: 'front', antenna: false
    },
    // German sports saloon: four doors, upright twin-kidney grille, long roof to a short boot
    falke: {
        kind: 'coupe', badge: 'FALKE ST6', L: 4.98, W: 1.9, wheelbase: 2.98, frontOH: 0.86, track: 1.62, tireR: 0.35, tireW: 0.275, rimInch: 20,
        plan:   [[0,0.84],[0.04,0.95],[0.1,0.99],[0.2,1.0],[0.45,0.98],[0.78,1.0],[0.92,0.98],[1,0.9]],
        top:    [[0,0.66],[0.04,0.76],[0.15,0.86],[0.28,0.94],[0.42,0.98],[0.8,1.01],[0.93,1.0],[1,0.95]],
        bottom: [[0,0.3],[0.04,0.2],[0.12,0.16],[0.5,0.15],[0.86,0.16],[0.95,0.26],[1,0.4]],
        nTop: 4.6, nBot: 5.2, rF: 0.18, rR: 0.12, belt: 0.88, flare: [0.04, 0.05], endH: 0.38,
        cab: [0.29, 0.43, 0.7, 0.86], roof: [[0.29,1.17],[0.43,1.41],[0.5,1.435],[0.7,1.41],[0.79,1.3],[0.86,1.12]],
        wsCurve: 1.5, rearCurve: 1.3, tumble: 0.36, rc: 0.07, crown: 0.035,
        doors: [{ x0: 1.06, x1: -0.02 }, { x0: -0.06, x1: -0.96 }], doorType: 'swing',
        side: [{ x0: 1.02, x1: 0.04, kind: 'glass', door: 0 }, { x0: 0.04, x1: -0.08, kind: 'pillar' }, { x0: -0.08, x1: -0.9, kind: 'glass', door: 1 }, { x0: -0.9, x1: -1.0, kind: 'pillar' }, { x0: -1.0, x1: -1.42, kind: 'glass' }],
        thSill: -0.43, hoodU0: 0.06, trunkU1: 0.97, hoodInset: 0.07,
        grille: { y: 0.53, z: 0.15, w: 0.22, h: 0.22 }, head: { y: 0.62, z: 0.6, w: 0.44, h: 0.14, kind: 'coupe' },
        tail: { y: 0.88, z: 0.6, w: 0.42, h: 0.14, kind: 'coupe' }, intake: { y: 0.32, w: 1.6, h: 0.32, kind: 'coupe' },
        exhaust: { y: 0.3, zs: [0.5, 0.62], r: 0.048 }, mirrorX: 0.98, gill: true,
        seats: { front: 0.05, rear: -0.82, rearScale: 1 }, engine: 'front', antenna: true
    },
    // Luxury off-roader: a box on big tyres, upright screen, round lamps, side pipes, spare wheel on the tailgate
    basalt: {
        kind: 'suv', badge: 'BASALT', L: 4.82, W: 1.98, wheelbase: 2.89, frontOH: 0.82, track: 1.66, tireR: 0.42, tireW: 0.3, rimInch: 20,
        plan:   [[0,0.92],[0.02,0.98],[0.06,1.0],[0.94,1.0],[0.98,0.98],[1,0.94]],
        top:    [[0,0.98],[0.03,1.05],[0.1,1.08],[0.27,1.1],[0.35,1.12],[0.9,1.14],[0.97,1.13],[1,1.1]],
        bottom: [[0,0.5],[0.04,0.36],[0.12,0.3],[0.5,0.29],[0.88,0.3],[0.96,0.38],[1,0.52]],
        nTop: 9, nBot: 8, rF: 0.08, rR: 0.06, belt: 0.92, flare: [0.05, 0.05], endH: 0.25,
        cab: [0.3, 0.36, 0.96, 0.995], roof: [[0.3,1.86],[0.36,1.94],[0.6,1.95],[0.96,1.94],[0.995,1.86]],
        wsCurve: 1.1, rearCurve: 1.0, tumble: 0.12, rc: 0.05, crown: 0.02,
        doors: [{ x0: 1.0, x1: -0.02 }, { x0: -0.06, x1: -0.88 }], doorType: 'swing',
        side: [{ x0: 0.96, x1: 0.04, kind: 'glass', door: 0 }, { x0: 0.04, x1: -0.08, kind: 'pillar' }, { x0: -0.08, x1: -0.84, kind: 'glass', door: 1 }, { x0: -0.84, x1: -0.98, kind: 'pillar' }, { x0: -0.98, x1: -2.1, kind: 'glass' }],
        thSill: -0.45, hoodU0: 0.04, trunkU1: 1.0, hoodInset: 0.05, hatch: true, tailgateTheta: 0.05,
        grille: { y: 0.84, z: 0, w: 0.86, h: 0.26, single: true }, head: { y: 0.88, z: 0.66, w: 0.3, h: 0.24, kind: 'round' },
        tail: { y: 1.0, z: 0.76, w: 0.3, h: 0.14, kind: 'coupe' }, intake: { y: 0.55, w: 1.5, h: 0.22, kind: 'coupe' },
        exhaust: { y: 0.4, zs: [0], r: 0.05, side: true }, spare: { y: 1.12 }, mirrorX: 0.9, gill: false,
        seats: { front: 0.22, rear: -0.7, rearScale: 1 }, engine: 'front', antenna: true
    },
    behemoth: {
        kind: 'suv', L: 5.0, W: 2.02, wheelbase: 2.98, frontOH: 0.95, track: 1.68, tireR: 0.4, tireW: 0.29, rimInch: 21,
        plan:   [[0,0.85],[0.03,0.95],[0.09,0.985],[0.19,1.0],[0.45,0.99],[0.78,1.0],[0.93,0.99],[1,0.93]],
        top:    [[0,0.82],[0.04,0.95],[0.12,1.03],[0.27,1.1],[0.4,1.14],[0.85,1.16],[0.96,1.14],[1,1.08]],
        bottom: [[0,0.42],[0.04,0.31],[0.12,0.25],[0.5,0.23],[0.88,0.25],[0.96,0.33],[1,0.5]],
        nTop: 4.2, nBot: 5.2, rF: 0.2, rR: 0.11, belt: 0.9, flare: [0.02, 0.025],
        cab: [0.265, 0.40, 0.925, 0.988], roof: [[0.265,1.6],[0.40,1.735],[0.6,1.755],[0.925,1.735],[0.988,1.62]],
        wsCurve: 1.5, rearCurve: 1.15, tumble: 0.3, rc: 0.08, crown: 0.04,
        doors: [{ x0: 1.1, x1: 0.02 }, { x0: -0.02, x1: -1.06 }], doorType: 'swing',
        side: [{ x0: 1.17, x1: 0.08, kind: 'glass', door: 0 }, { x0: 0.08, x1: -0.04, kind: 'pillar' }, { x0: -0.04, x1: -1.0, kind: 'glass', door: 1 }, { x0: -1.0, x1: -1.1, kind: 'pillar' }, { x0: -1.1, x1: -2.02, kind: 'glass' }],
        thSill: -0.45, hoodU0: 0.055, trunkU1: 1.0, hoodInset: 0.06, hatch: true, tailgateTheta: 0.05,
        grille: { y: 0.71, z: 0.175, w: 0.31, h: 0.3 }, head: { y: 0.865, z: 0.64, w: 0.46, h: 0.13, kind: 'suv' },
        tail: { y: 1.02, z: 0.72, w: 0.36, h: 0.15, kind: 'coupe' }, intake: { y: 0.46, w: 1.6, h: 0.3, kind: 'coupe' },
        exhaust: { y: 0.37, zs: [0.42, 0.56], r: 0.05 }, mirrorX: 0.98, gill: true, roofRails: true,
        seats: { front: 0.05, rear: -0.9, rearScale: 1 }, engine: 'front', antenna: true
    }
};

// Body-colour scoop with a black mouth at its tall end (local -x); callers turn it to face the wind
function scoopGroup(s, M) {
    const sg = new THREE.Group();
    const shell = new THREE.Shape();
    shell.moveTo(-s.l / 2, 0); shell.lineTo(s.l / 2, 0); shell.quadraticCurveTo(s.l * 0.1, s.h * 0.9, -s.l * 0.42, s.h); shell.lineTo(-s.l / 2, s.h * 0.85); shell.closePath();
    const geo = new THREE.ExtrudeGeometry(shell, { depth: s.w, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.018, bevelSegments: 4, curveSegments: 14 });
    geo.translate(0, 0, -s.w / 2);
    sg.add(mesh(geo, M.paint));
    sg.add(mesh(new THREE.PlaneGeometry(s.w * 0.86, s.h * 0.62).rotateY(-Math.PI / 2), M.gap, { pos: [-s.l / 2 - 0.021, s.h * 0.45, 0], shadow: false }));
    sg.rotation.y = Math.PI;
    return sg;
}

function buildCar(P) {
    const V = newVehicle('car');
    V.preset = P;
    const M = V.mats;
    const L = P.L, xF = L / 2, W2 = P.W / 2;
    const plan = curve(P.plan), topF = curve(P.top), botF = curve(P.bottom), roofF = curve(P.roof);
    const xu = u => xF - u * L, ux = x => (xF - x) / L;
    const [uw0, uw1, ur1, ub] = P.cab;
    const thB = Math.acos(Math.pow(P.belt, P.nTop / 2));
    const thHood = thB + P.hoodInset, thTrunk = P.hatch ? P.tailgateTheta : thB + P.hoodInset;
    const axles = [{ x: xF - P.frontOH, flare: P.flare[0] }, { x: xF - P.frontOH - P.wheelbase, flare: P.flare[1] }];
    const archR = P.tireR + 0.035, zWheel = P.track / 2, zIn = zWheel - P.tireW / 2 - 0.045;
    const G = 0.0035, gu = G / L, gth = 0.007;

    const A = [0, 0, 0], B = [0, 0, 0];
    function raw(u, th, out) {
        const w = W2 * plan(u), b = botF(u), t = topF(u);
        const df = u * L, dr = (1 - u) * L;
        let e = 1;
        if (df < P.rF) e = Math.sqrt(Math.max(0, 1 - (1 - df / P.rF) ** 2));
        else if (dr < P.rR) e = Math.sqrt(Math.max(0, 1 - (1 - dr / P.rR) ** 2));
        const c = (t + b) / 2, h = (t - b) / 2, n = th > 0 ? P.nTop : P.nBot;
        out[0] = xu(u);
        out[1] = c + h * Math.pow(e, P.endH ?? 0.45) * spow(Math.sin(th), 2 / n);
        out[2] = w * e * Math.pow(Math.max(0, Math.cos(th)), 2 / n);
        return out;
    }
    // Fender: where the body top is lower than the wheel arch (low hypercar noses), stretch the outboard
    // shoulder up into a smooth hump that covers the tyre with a skin of sheet metal. Without it the arch cut
    // collapses the body onto the wheel-well liner (z-fighting) and the tyre pokes through the wing.
    function fender(u, x, y, z) {
        const y0 = P.tireR + 0.12, top = topF(u);
        if (y <= y0) return y;
        let lift = 0;
        for (const a of axles) {
            const dx = x - a.x;
            const need = P.tireR + (archR + 0.075) * Math.sqrt(Math.max(0, 1 - (dx / (archR + 0.3)) ** 2)) + 0.02;
            if (need > top) lift = Math.max(lift, (need - y0) / Math.max(0.02, top - y0) - 1);
        }
        return lift > 0 ? y0 + (y - y0) * (1 + lift * smooth(zIn - 0.32, zIn + 0.02, Math.abs(z))) : y;
    }
    function bodyPt(u, th, out) {
        raw(u, th, out);
        let x = out[0], z = out[2];
        let y = fender(u, x, out[1], z);
        for (const a of axles) {
            const dx = x - a.x;
            const dist = Math.hypot(dx, y - P.tireR);
            const fl = a.flare * Math.exp(-(((dist - archR - 0.05) / 0.17) ** 2)) * smooth(P.tireR - 0.3, P.tireR + 0.02, y) * smooth(0.55 * W2, 0.85 * W2, z);
            z *= 1 + fl;
            if (Math.abs(dx) < archR) {
                const yA = P.tireR + Math.sqrt(archR * archR - dx * dx);
                if (y < yA) y += (yA - y) * smooth(zIn - 0.05, zIn, z);
            }
        }
        out[1] = y; out[2] = z;
        return out;
    }
    const cabK = u => {
        if (u <= uw0 || u >= ub) return 0;
        if (u < uw1) return 1 - Math.pow(1 - (u - uw0) / (uw1 - uw0), P.wsCurve);
        if (u <= ur1) return 1;
        return 1 - Math.pow((u - ur1) / (ub - ur1), P.rearCurve);
    };

    // ---- sample lists
    const uBreaks = [P.hoodU0, uw0, ub, P.trunkU1, uw1, ur1];
    P.doors.forEach(d => uBreaks.push(ux(d.x0), ux(d.x1)));
    const ends = [];
    for (let i = 1; i < 14; i++) { const t = 1 - Math.cos(i / 14 * Math.PI / 2); ends.push(t * P.rF / L, 1 - t * P.rR / L); }
    const uList = sampleList(0, 1, Math.round(L / 0.02), uBreaks, gu, ends);
    const thBreaks = [P.thSill, thB, thHood, thTrunk];
    const thList = sampleList(-Math.PI / 2, Math.PI / 2, 84, thBreaks, gth);
    const cols = [];
    thList.forEach(t => cols.push([t, 1]));
    for (let j = thList.length - 2; j >= 0; j--) cols.push([thList[j], -1]);
    const nu = uList.length, nv = cols.length;

    const pos = new Float32Array(nu * nv * 3), uvs = new Float32Array(nu * nv * 2);
    const tmp = [0, 0, 0];
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
        bodyPt(uList[i], cols[j][0], tmp);
        const k = (i * nv + j);
        pos[k * 3] = tmp[0]; pos[k * 3 + 1] = tmp[1]; pos[k * 3 + 2] = tmp[2] * cols[j][1];
        uvs[k * 2] = tmp[0]; uvs[k * 2 + 1] = j / (nv - 1) * 4.2;
    }
    const bodyFull = gridGeometry(pos, uvs, nu, nv);

    const inR = (v, a, b) => v > Math.min(a, b) && v < Math.max(a, b);
    const bodyPatches = splitGrid(bodyFull, nu, nv, (i, j) => {
        const uc = (uList[i] + uList[i + 1]) / 2;
        const thc = (cols[j][0] + cols[j + 1][0]) / 2;
        const side = j + 1 > thList.length - 1 ? -1 : 1;
        const x = xu(uc);
        if (uc > uw0 && uc < ub && thc > thB) return null; // cabin opening (greenhouse covers it)
        for (let k = 0; k < P.doors.length; k++) {
            const d = P.doors[k];
            if (inR(x, d.x1 + G, d.x0 - G) && thc > P.thSill + gth && thc < thB - gth) return `door${k}${side > 0 ? 'R' : 'L'}`;
            if (inR(x, d.x1 - G, d.x0 + G) && thc > P.thSill - gth && thc < thB + gth) return 'gap';
        }
        if (uc > P.hoodU0 + gu && uc < uw0 - gu && thc > thHood + gth) return 'hood';
        if (uc > P.hoodU0 - gu && uc < uw0 + gu && thc > thHood - gth) return 'gap';
        if (uc > ub + gu && uc < P.trunkU1 - gu && thc > thTrunk + gth) return 'trunk';
        if (uc > ub - gu && uc < P.trunkU1 + gu && thc > thTrunk - gth) return 'gap';
        return 'paint';
    });

    // ---- greenhouse
    const sS = 0.42, sC = 0.53, sBelt = 0.035, sTop = 0.03, sFrit = 0.035;
    const gu0 = uList.findIndex(u => u >= uw0 - 1e-6), gu1 = uList.findIndex(u => u >= ub - 1e-6);
    const guList = uList.slice(gu0, gu1 + 1);
    const sList = sampleList(0, 1, 44, [sBelt, sS - sTop, sS, sC, sC + sFrit], 0);
    const gcols = [];
    sList.forEach(s => gcols.push([s, 1]));
    for (let j = sList.length - 2; j >= 0; j--) gcols.push([sList[j], -1]);
    const gnu = guList.length, gnv = gcols.length;
    const gpos = new Float32Array(gnu * gnv * 3), guv = new Float32Array(gnu * gnv * 2);
    for (let i = 0; i < gnu; i++) for (let j = 0; j < gnv; j++) {
        const u = guList[i], s = gcols[j][0], k = cabK(u);
        const th = thB + s * (Math.PI / 2 - thB);
        raw(u, th, A); raw(u, thB, B);
        A[1] = fender(u, A[0], A[1], A[2]); B[1] = fender(u, B[0], B[1], B[2]);
        const yb = B[1], zb = B[2], yR = roofF(u), H = Math.max(1e-4, yR - yb);
        const zt = zb - P.tumble * H, rc = Math.min(P.rc, H * 0.3);
        let ry, rz;
        if (s <= sS) { const t = s / sS; ry = yb + t * (H - rc); rz = zb + (zt - zb) * (t * (H - rc) / H); }
        else if (s <= sC) {
            const t = (s - sS) / (sC - sS);
            const Ay = yb + H - rc, Az = zb + (zt - zb) * ((H - rc) / H), Cy = yR, Cz = zt, By = yR, Bz = zt - rc;
            ry = (1 - t) ** 2 * Ay + 2 * (1 - t) * t * Cy + t * t * By; rz = (1 - t) ** 2 * Az + 2 * (1 - t) * t * Cz + t * t * Bz;
        } else { const t = (s - sC) / (1 - sC); rz = (zt - rc) * (1 - t); ry = yR + P.crown * (1 - (1 - t) ** 2); }
        const q = i * gnv + j;
        gpos[q * 3] = A[0]; gpos[q * 3 + 1] = lerp(A[1], ry, k); gpos[q * 3 + 2] = lerp(A[2], rz, k) * gcols[j][1];
        guv[q * 2] = A[0] * 1.2; guv[q * 2 + 1] = j / (gnv - 1) * 3;
    }
    const ghFull = gridGeometry(gpos, guv, gnu, gnv);
    const xw0 = xu(uw0), xw1 = xu(uw1), xr1 = xu(ur1), xb = xu(ub);
    const ghPatches = splitGrid(ghFull, gnu, gnv, (i, j) => {
        const uc = (guList[i] + guList[i + 1]) / 2, sc = (gcols[j][0] + gcols[j + 1][0]) / 2;
        const side = j + 1 > sList.length - 1 ? -1 : 1, sk = side > 0 ? 'R' : 'L';
        const x = xu(uc), k = cabK(uc);
        if (sc < sS) {
            const seg = P.side.find(s => x <= s.x0 && x > s.x1);
            if (!seg) return 'paint';
            const pre = seg.door !== undefined ? `door${seg.door}${sk}:` : '';
            if (seg.kind === 'pillar') return pre + 'black';
            if (seg.kind === 'glass') {
                if (k < 0.2) return pre + 'black';
                if (sc < sBelt || sc > sS - sTop) return pre + 'trim';
                return pre + 'glass';
            }
            return pre + 'paint';
        }
        if (sc < sC) return 'paint';
        if (x > xw1) return (sc < sC + sFrit || x > xw0 - 0.06) ? 'black' : 'glass';
        if (x < xr1) {
            const key = (sc < sC + sFrit || x < xb + 0.05) ? 'black' : 'glass';
            return P.hatch ? 'trunk:' + key : (P.engineCoverGlass && key === 'glass' ? 'glass' : key);
        }
        return 'roof';
    });

    // ---- assemble meshes
    const matFor = k => ({ paint: M.paint, gap: M.gap, black: M.black, trim: M.trim, glass: M.glass, roof: M.paint }[k]);
    const body = mesh(bodyPatches.paint, M.paint); V.group.add(body);
    V.group.add(mesh(bodyPatches.paint, M.inner, { shadow: false }));
    if (bodyPatches.gap) V.group.add(mesh(bodyPatches.gap, M.gap, { shadow: false }));
    V.body = body;
    const ghStatic = [];
    for (const k in ghPatches) {
        if (k.includes(':')) continue;
        const m = mesh(ghPatches[k], k === 'roof' ? M.paint : matFor(k));
        if (k === 'glass') m.castShadow = false;
        V.group.add(m); ghStatic.push(m);
        if (k === 'roof') V.roofMesh = m;
        if (k === 'paint' || k === 'roof') V.group.add(mesh(ghPatches[k], M.headliner, { shadow: false }));
    }

    // doors
    const doorMeshes = V.doorMeshes = [];
    P.doors.forEach((d, k) => {
        for (const side of [1, -1]) {
            const sk = side > 0 ? 'R' : 'L', key = `door${k}${sk}`;
            raw(ux(d.x0), 0, A);
            const pv = new THREE.Vector3(d.x0, 0.6, side * A[2]);
            let pivot;
            if (P.doorType === 'scissor') pivot = addPart(V, key, pv, 'z', -1.2, { group: 'doors' });
            else pivot = addPart(V, key, pv, 'y', side * 1.05, { group: 'doors' });
            if (!bodyPatches[key]) continue;
            const dm = attach(pivot, mesh(bodyPatches[key], M.paint)); dm.userData.part = key;
            attach(pivot, mesh(bodyPatches[key], M.doorCard, { shadow: false }));
            doorMeshes.push({ mesh: dm, pivot, side, k });
            for (const sub of ['glass', 'trim', 'black', 'paint']) {
                const gk = ghPatches[`${key}:${sub}`]; if (!gk) continue;
                const gm = attach(pivot, mesh(gk, matFor(sub)));
                gm.userData.part = key;
                if (sub === 'glass') { gm.castShadow = false; gm.material = M.glass.clone(); gm.userData.baseY = gm.position.y; V.parts[key].glass = gm; }
            }
        }
    });

    // hood
    {
        raw(uw0, Math.PI / 2, A);
        const pivot = addPart(V, 'hood', new THREE.Vector3(xw0, A[1], 0), 'z', P.engine === 'mid' ? 0.95 : 0.9);
        const hm = attach(pivot, mesh(bodyPatches.hood, M.paint)); hm.userData.part = 'hood';
        attach(pivot, mesh(bodyPatches.hood, M.inner, { shadow: false }));
        V.hoodMesh = hm;
        // shaker-style hood scoop in body colour, with a black mouth; rides on the hood when it opens
        if (P.scoop) {
            const s = P.scoop, x = xu(s.u);
            V.group.updateMatrixWorld(true);
            const h0 = hit([hm], new THREE.Vector3(x, 4, 0), new THREE.Vector3(0, -1, 0));
            if (h0) {
                const sg = scoopGroup(s, M);
                sg.position.set(x, h0.point.y - 0.012, 0);
                attach(pivot, sg); sg.traverse(o => { if (o.isMesh) o.userData.part = 'hood'; });
            }
        }
    }
    // trunk / tailgate / engine cover
    {
        let pv;
        if (P.hatch) { pv = new THREE.Vector3(xr1, roofF(ur1) + P.crown, 0); }
        else { raw(ub, Math.PI / 2, A); pv = new THREE.Vector3(xb, A[1], 0); }
        const pivot = addPart(V, 'trunk', pv, 'z', P.hatch ? -1.2 : (P.engine === 'mid' ? -1.0 : -1.05));
        const tm = attach(pivot, mesh(bodyPatches.trunk, M.paint)); tm.userData.part = 'trunk';
        attach(pivot, mesh(bodyPatches.trunk, M.inner, { shadow: false }));
        V.trunkMesh = tm;
        for (const sub of ['glass', 'black']) {
            const gk = ghPatches[`trunk:${sub}`]; if (!gk) continue;
            const gm = attach(pivot, mesh(gk, matFor(sub))); gm.userData.part = 'trunk';
            if (sub === 'glass') gm.castShadow = false;
        }
    }
    V.clickables = [];
    V.group.traverse(o => { if (o.userData.part) V.clickables.push(o); });

    // ---- wheel well liners
    for (const a of axles) for (const side of [1, -1]) {
        const len = W2 + 0.02 - (zIn - 0.06);
        const liner = new THREE.Mesh(new THREE.CylinderGeometry(archR - 0.006, archR - 0.006, len, 40, 1, true, Math.PI - 1.75, 3.5), M.dark);
        liner.geometry.rotateX(Math.PI / 2);
        liner.position.set(a.x, P.tireR, side * ((zIn - 0.06) + len / 2));
        V.group.add(liner);
    }
    V.group.updateMatrixWorld(true);

    // ---- wheels
    axles.forEach((a, ai) => { for (const side of [1, -1]) addWheelSlot(V, a.x, P.tireR, side * zWheel, ai === 0, side); });
    V.wheelSpec = () => {
        const inch = P.rimInch + (choice('wsize').inch || 0);
        return { R: P.tireR, rimR: inch * 0.0127, W: P.tireW, design: state.sel.wheel, hubR: 0.075, concave: state.sel.wheel === 'aero' ? 0.015 : 0.045, discR: inch * 0.0127 * 0.78 };
    };

    const bodyT = [{ mesh: body, parent: V.group }];

    // ---- front: grille, headlights, intakes, splitter
    V.headMats = {};
    // rays dead on the centreline can slip through the seam at the tip of the nose: nudge and retry
    const front = (y, z) => hit([body], new THREE.Vector3(xF + 1, y, z), new THREE.Vector3(-1, 0, 0)) || hit([body], new THREE.Vector3(xF + 1, y + 0.002, z + 0.003), new THREE.Vector3(-1, 0, 0));
    if (P.grille) {
        V.grilleFrames = [];
        const gr = P.grille;
        // a pair of grilles either side of the centre, or (single) one wide grille across the nose
        for (const side of gr.single ? [0] : [1, -1]) {
            const h0 = front(gr.y, side * gr.z); if (!h0) continue;
            const g = new THREE.Group();
            const outer = roundedRectShape(gr.w, gr.h, 0.05, 0.02);
            const frame = roundedRectShape(gr.w, gr.h, 0.05, 0.02);
            frame.holes.push(new THREE.Path(roundedRectShape(gr.w - 0.032, gr.h - 0.032, 0.035, 0.016).getPoints(24)));
            const fm = mesh(new THREE.ExtrudeGeometry(frame, { depth: 0.035, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.006, bevelSegments: 3, curveSegments: 16 }), M.trim);
            g.add(fm); V.grilleFrames.push(fm);
            // The group sits 0.02 inside the nose, so the frame reads as set into the bumper rather than stuck on it.
            // The black backing and the slats sit in front of the paint surface (z > 0.02), or the paint shows through.
            g.add(mesh(new THREE.ShapeGeometry(outer, 16), M.gap, { pos: [0, 0, 0.025] }));
            const nSl = Math.round(gr.w / 0.028);
            for (let i = 1; i < nSl; i++) {
                const sx = -gr.w / 2 + i * gr.w / nSl;
                g.add(mesh(new THREE.BoxGeometry(0.007, gr.h - 0.04, 0.014), M.black, { pos: [sx, 0, 0.033] }));
            }
            g.position.copy(h0.point).addScaledVector(h0.normal, -0.02);
            g.lookAt(h0.point.clone().add(h0.normal.clone().setY(h0.normal.y * 0.5)));
            V.group.add(g);
        }
        // centre roundel above the grille
        const hl = front(gr.y + gr.h / 2 + 0.07, 0);
        if (hl) addDecal(bodyT, hl.point, hl.normal, new THREE.Vector3(0.085, 0.085, 0.2), decalMat(TEX.logo, { rough: 0.2 }));
    }
    for (const side of [1, -1]) {
        const hd = P.head, h0 = front(hd.y, side * hd.z); if (!h0) continue;
        const mirror = side < 0;
        const dir = new THREE.Vector3(1, 0.05, side * 0.45).normalize();
        for (const laser of [false, true]) {
            const mat = decalMat(headlightTex(hd.kind, false, mirror, laser), { emissiveMap: headlightTex(hd.kind, true, mirror, laser), emissive: '#e8f2ff' });
            const ms = addDecal(bodyT, h0.point, dir, new THREE.Vector3(hd.w, hd.h, 0.6), mat, { minDot: 0.05 });
            ms.forEach(m => { m.visible = !laser; m.userData.laser = laser; });
            (V.headMats[laser ? 'laser' : 'led'] = V.headMats[laser ? 'laser' : 'led'] || []).push(...ms);
            V.lightsHead.push(mat);
        }
        const spot = new THREE.SpotLight(0xeaf2ff, 0, 30, 0.42, 0.6, 1.2);
        spot.position.copy(h0.point).add(new THREE.Vector3(0.05, 0, 0));
        spot.target.position.set(h0.point.x + 8, 0, h0.point.z * 1.2);
        V.group.add(spot, spot.target); V.spots.push(spot);
    }
    {
        const it = P.intake, h0 = front(it.y, 0);
        if (h0) addDecal(bodyT, h0.point, new THREE.Vector3(1, 0, 0), new THREE.Vector3(it.w, it.h, 0.9), decalMat(intakeTex(it.kind), { rough: 0.5, cc: 0, metal: 0 }), { minDot: 0.35 });
    }
    // front splitter (carbon / black) follows the bumper footprint
    {
        const pts = [], thS = -Math.PI / 2 + 0.35;
        const n = 16;
        for (let i = 0; i <= n; i++) { const u = 0.002 + 0.1 * (i / n); raw(u, thS, A); pts.push(new THREE.Vector2(A[0] + 0.025 * (1 - i / n), A[2] + 0.03)); }
        const right = pts.slice().reverse(), left = pts.map(p => new THREE.Vector2(p.x, -p.y));
        const shp = new THREE.Shape([...right, ...left]);
        const sg = new THREE.ExtrudeGeometry(shp, { depth: 0.014, bevelEnabled: false });
        sg.rotateX(Math.PI / 2);
        raw(0.05, thS, A);
        const sp = mesh(sg, M.carbon, { pos: [0, A[1] + 0.006, 0] });
        V.group.add(sp); V.extras.splitter = sp;
    }

    // ---- sides: gills, mirrors, handles
    if (P.gill) {
        for (const side of [1, -1]) {
            const x = axles[0].x - archR - 0.16;
            const h0 = hit([body], new THREE.Vector3(x, (P.tireR + archR) * 0.86, side * 3), new THREE.Vector3(0, 0, -side));
            if (h0) addDecal(bodyT, h0.point, h0.normal, new THREE.Vector3(0.24, 0.12, 0.3), decalMat(gillTex(side < 0), { rough: 0.2 }));
        }
    }
    V.mirrorCaps = [];
    for (const dm of doorMeshes) {
        if (dm.k !== 0) continue;
        const side = dm.side, pivot = dm.pivot;
        raw(ux(P.mirrorX), thB, A);
        const base = new THREE.Vector3(P.mirrorX, A[1] + 0.05, side * (A[2] - 0.01));
        const g = new THREE.Group();
        g.add(mesh(new RoundedBoxGeometry(0.11, 0.035, 0.1, 2, 0.012), M.black, { pos: [0, 0, side * 0.04] }));
        const cap = mesh(new THREE.SphereGeometry(1, 32, 16), M.paint, { pos: [-0.02, 0.05, side * 0.15], scale: [0.075, 0.055, 0.115] });
        g.add(cap); V.mirrorCaps.push(cap);
        const mg = mesh(new THREE.CircleGeometry(1, 32), M.mirrorGlass, { pos: [-0.072, 0.05, side * 0.15], rot: [0, -Math.PI / 2, 0], scale: [0.1, 0.045, 1], shadow: false });
        g.add(mg);
        g.position.copy(base); g.userData.part = dm.mesh.userData.part;
        attach(pivot, g);
    }
    for (const dm of doorMeshes) {
        const d = P.doors[dm.k], side = dm.side;
        const hx = d.x1 + 0.2;
        raw(ux(hx), thB, A);
        const h0 = hit([dm.mesh], new THREE.Vector3(hx, A[1] - 0.075, side * 3), new THREE.Vector3(0, 0, -side));
        if (!h0) continue;
        const hm = mesh(new RoundedBoxGeometry(0.17, 0.026, 0.03, 2, 0.01), M.trim, { shadow: false });
        hm.position.copy(h0.point).addScaledVector(h0.normal, -0.008);
        hm.lookAt(h0.point.clone().add(h0.normal)); hm.rotateY(Math.PI / 2);
        hm.position.copy(dm.pivot.worldToLocal(hm.position.clone()));
        dm.pivot.add(hm);
    }

    // ---- rear: taillights, diffuser, exhausts, badge
    const rearT = [{ mesh: body, parent: V.group }];
    if (V.trunkMesh) rearT.push({ mesh: V.trunkMesh, parent: V.parts.trunk.pivot });
    const back = (y, z) => hit([body, V.trunkMesh], new THREE.Vector3(-xF - 1, y, z), new THREE.Vector3(1, 0, 0));
    for (const side of [1, -1]) {
        const tl = P.tail, h0 = back(tl.y, side * tl.z); if (!h0) continue;
        const dir = new THREE.Vector3(-1, 0.05, side * 0.55).normalize();
        const mat = decalMat(taillightTex(tl.kind, false, side > 0), { emissiveMap: taillightTex(tl.kind, true, side > 0), emissive: '#ff1a1a' });
        addDecal(rearT, h0.point, dir, new THREE.Vector3(tl.w, tl.h, 0.6), mat, { minDot: 0.05 });
        V.lightsTail.push(mat);
    }
    {
        const hb = back(P.tail.y + 0.02, 0);
        if (hb) addDecal(rearT, hb.point, new THREE.Vector3(-1, 0.25, 0), new THREE.Vector3(0.08, 0.08, 0.3), decalMat(TEX.logo, { rough: 0.2 }));
        const hn = back(P.tail.y - 0.1, 0.0);
        if (hn) addDecal(rearT, hn.point, new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0.36, 0.06, 0.3), decalMat(textTex(P.badge || (P.kind === 'suv' ? 'BEHEMOTH' : P.kind === 'hyper' ? 'VORTEX' : 'SPECTRE'), { color: '#d8dbe0' }), { metal: 0.8, rough: 0.2 }));
    }
    {
        raw(0.985, -Math.PI / 2 + 0.3, A);
        const dw = P.W * 0.62;
        const dg = new THREE.Group();
        dg.add(mesh(new THREE.BoxGeometry(0.34, 0.025, dw), M.plastic, { pos: [0, 0, 0] }));
        for (let i = 0; i < 7; i++) dg.add(mesh(new THREE.BoxGeometry(0.32, 0.1, 0.008), M.plastic, { pos: [0, 0.05, -dw / 2 + 0.06 + i * (dw - 0.12) / 6] }));
        dg.position.set(A[0] + 0.12, A[1] + 0.02, 0);
        dg.rotation.z = -0.12;
        V.group.add(dg); V.extras.diffuser = dg;
    }
    V.exhausts = [];
    {
        const ex = P.exhaust;
        // side exits: twin pipes poking out under each sill, just ahead of the rear wheels
        if (ex.side) for (const side of [1, -1]) for (const dx of [0, 0.13]) {
            const x = axles[1].x + archR + 0.12 + dx;
            const h0 = hit([body], new THREE.Vector3(x, ex.y + 0.08, side * 3), new THREE.Vector3(0, 0, -side));
            const zEdge = h0 ? Math.abs(h0.point.z) : W2 - 0.04;
            const tg = new THREE.Group();
            tg.add(mesh(new THREE.CylinderGeometry(ex.r, ex.r, 0.3, 28, 1, true).rotateZ(Math.PI / 2), M.exhaust, { shadow: false }));
            tg.add(mesh(new THREE.TorusGeometry(ex.r, 0.006, 8, 28).rotateY(Math.PI / 2), M.exhaust, { pos: [-0.15, 0, 0], shadow: false }));
            tg.add(mesh(new THREE.CircleGeometry(ex.r * 0.95, 24).rotateY(-Math.PI / 2), M.gap, { pos: [-0.12, 0, 0], shadow: false }));
            tg.rotation.y = side * Math.PI / 2;           // open end faces outward
            tg.position.set(x, ex.y, side * (zEdge - 0.1));
            V.group.add(tg); V.exhausts.push(tg);
        }
        const zs = ex.side ? [] : ex.center ? [ex.zs[0], -ex.zs[0]] : [...ex.zs, ...ex.zs.map(z => -z)];
        for (const z of zs) {
            const h0 = back(ex.y, z);
            const xr = h0 ? h0.point.x : -xF + 0.05;
            const tg = new THREE.Group();
            tg.add(mesh(new THREE.CylinderGeometry(ex.r, ex.r * 0.92, 0.16, 32, 1, true).rotateZ(Math.PI / 2), M.exhaust, { shadow: false }));
            tg.add(mesh(new THREE.TorusGeometry(ex.r, 0.006, 8, 32).rotateY(Math.PI / 2), M.exhaust, { pos: [-0.08, 0, 0], shadow: false }));
            tg.add(mesh(new THREE.CircleGeometry(ex.r * 0.95, 24).rotateY(-Math.PI / 2), M.gap, { pos: [-0.02, 0, 0], shadow: false }));
            tg.position.set(xr + 0.035, ex.y, z);
            V.group.add(tg); V.exhausts.push(tg);
        }
    }

    // spare wheel on the tailgate under a body-colour cover, off-roader style
    if (P.spare && V.trunkMesh) {
        V.group.updateMatrixWorld(true);
        const backs = [body]; V.parts.trunk.pivot.traverse(o => { if (o.isMesh) backs.push(o); });
        const yc = P.spare.y, hs = hit(backs, new THREE.Vector3(-xF - 2, yc, 0.003), new THREE.Vector3(1, 0, 0));
        if (hs) {
            const R = P.tireR * 0.92, T = P.tireW * 0.9, sp = new THREE.Group();
            const rubber = std({ color: '#121214', roughness: 0.92 });
            sp.add(mesh(new THREE.TorusGeometry(R - T * 0.32, T * 0.4, 18, 48).rotateY(Math.PI / 2), rubber));
            sp.add(mesh(new THREE.CylinderGeometry(R - T * 0.05, R - T * 0.05, T * 0.8, 48).rotateZ(Math.PI / 2), M.paint));
            sp.add(mesh(new THREE.TorusGeometry(R - T * 0.07, 0.012, 8, 48).rotateY(Math.PI / 2), M.trim, { pos: [-T * 0.4, 0, 0] }));
            sp.add(mesh(new THREE.CircleGeometry(R * 0.34, 40).rotateY(-Math.PI / 2), M.black, { pos: [-T * 0.41, 0, 0] }));
            sp.add(mesh(new THREE.CircleGeometry(R * 0.22, 40).rotateY(-Math.PI / 2), decalMat(TEX.logo, { rough: 0.2 }), { pos: [-T * 0.415, 0, 0], shadow: false }));
            sp.position.set(hs.point.x - T * 0.42 - 0.03, yc, 0);
            V.group.add(sp); attach(V.parts.trunk.pivot, sp); sp.traverse(o => { if (o.isMesh) o.userData.part = 'trunk'; });
        }
    }

    // ---- roof accessories
    V.group.updateMatrixWorld(true);
    const roofHit = (x, z) => hit([V.roofMesh, ...ghStatic].filter(Boolean), new THREE.Vector3(x, 4, z), new THREE.Vector3(0, -1, 0));
    if (P.antenna) {
        const h0 = roofHit(xr1 + 0.18, 0);
        if (h0) {
            const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(0.2, 0); s.quadraticCurveTo(0.05, 0.04, 0, 0.07); s.closePath();
            const ag = new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.008, bevelSegments: 3 });
            ag.translate(-0.08, 0, -0.025);
            V.group.add(mesh(ag, M.paint, { pos: [h0.point.x, h0.point.y - 0.005, 0] }));
        }
    }
    if (P.roofRails) {
        for (const side of [1, -1]) {
            const pts = [];
            for (let i = 0; i <= 12; i++) {
                const x = lerp(xw1 - 0.05, xr1 + 0.12, i / 12);
                const h0 = roofHit(x, side * 0.58);
                if (h0) pts.push(new THREE.Vector3(x, h0.point.y + 0.045, side * 0.58));
            }
            if (pts.length > 3) V.group.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.014, 10), M.trim));
        }
    }
    // Le Mans shark fin: carbon blade from the roof to the tail. The rear half rides on the engine cover.
    if (P.fin) {
        const surf = x => { const h0 = hit([V.trunkMesh, V.roofMesh, ...ghStatic].filter(Boolean), new THREE.Vector3(x, 4, 0), new THREE.Vector3(0, -1, 0)); return h0 ? h0.point.y : null; };
        const xa = xr1 + 0.02, xz = xu(0.95), ya = surf(xa), yz = surf(xz);
        if (ya !== null && yz !== null) {
            const topY = x => lerp(ya + 0.015, yz + 0.27, Math.pow((xa - x) / (xa - xz), 0.8));
            const piece = (x0, x1, parent) => {
                const pts = [], n = 12;
                for (let i = 0; i <= n; i++) { const x = lerp(x0, x1, i / n); pts.push(new THREE.Vector2(x, topY(x))); }
                for (let i = n; i >= 0; i--) { const x = lerp(x0, x1, i / n), y = surf(x); pts.push(new THREE.Vector2(x, (y ?? topY(x)) - 0.03)); }
                const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts), { depth: 0.012, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 2 });
                g.translate(0, 0, -0.006);
                const m = mesh(g, M.carbon); V.group.add(m);
                if (parent) attach(parent, m);
            };
            piece(xa, xb, null);
            piece(xb, xz, V.parts.trunk.pivot);
        }
    }

    // Rally kit: a four-lamp light pod on the bonnet, a roof scoop and mud flaps behind every wheel
    if (P.rally) {
        V.group.updateMatrixWorld(true);
        const hp = V.parts.hood.pivot, xp = xu(P.hoodU0 + 0.05);
        const hh = hit([V.hoodMesh], new THREE.Vector3(xp, 4, 0), new THREE.Vector3(0, -1, 0));
        if (hh) {
            const pod = new THREE.Group();
            pod.add(mesh(new RoundedBoxGeometry(0.07, 0.05, 1.02, 2, 0.015), M.black, { pos: [0, 0.03, 0] }));
            for (const side of [1, -1]) pod.add(mesh(new THREE.BoxGeometry(0.05, 0.06, 0.03), M.black, { pos: [-0.04, 0.0, side * 0.46] }));
            const lens = phys({ color: '#dfe6ee', emissive: '#fff4dc', emissiveIntensity: 0, roughness: 0.15, metalness: 0, clearcoat: 1 });
            V.lightsHead.push(lens);
            for (const z of [-0.39, -0.13, 0.13, 0.39]) {
                const can = new THREE.Group();
                can.add(mesh(new THREE.CylinderGeometry(0.072, 0.066, 0.07, 28).rotateZ(Math.PI / 2), M.black));
                can.add(mesh(new THREE.TorusGeometry(0.066, 0.008, 8, 28).rotateY(Math.PI / 2), M.trim, { pos: [0.036, 0, 0] }));
                can.add(mesh(new THREE.CircleGeometry(0.06, 28).rotateY(Math.PI / 2), lens, { pos: [0.037, 0, 0], shadow: false }));
                can.add(mesh(new THREE.BoxGeometry(0.004, 0.05, 0.004), M.black, { pos: [0.039, 0, 0], shadow: false }));
                can.position.set(0.02, 0.09, z); pod.add(can);
            }
            pod.position.set(xp, hh.point.y + 0.01, 0);
            attach(hp, pod); pod.traverse(o => { if (o.isMesh) o.userData.part = 'hood'; });
        }
        const rh = roofHit(xw1 - 0.32, 0);
        if (rh) { const rs = scoopGroup({ w: 0.3, l: 0.34, h: 0.07 }, M); rs.position.set(xw1 - 0.32, rh.point.y - 0.012, 0); V.group.add(rs); }
        const flapTex = canvasTex(128, 160, (ctx, w, h) => {
            ctx.fillStyle = '#0e0f11'; ctx.fillRect(0, 0, w, h);
            ctx.fillStyle = '#d9b03c'; ctx.fillRect(0, h - 34, w, 10);
            ctx.fillStyle = '#eef0f2'; ctx.font = '800 20px Orbitron, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('VELONIX', w / 2, h - 46);
        });
        const flapM = std({ map: flapTex, roughness: 0.85, metalness: 0 });
        for (const a of axles) for (const side of [1, -1]) {
            const fh = P.tireR + 0.04;
            V.group.add(mesh(new THREE.BoxGeometry(0.01, fh, P.tireW + 0.07), flapM, { pos: [a.x - archR * 0.96, 0.07 + fh / 2, side * zWheel] }));
        }
    }

    // ---- aero: lip spoiler & GT wing on trunk
    {
        const tp = V.parts.trunk.pivot;
        const rearX = xu(P.trunkU1) + 0.07;
        const tHit = z => hit([V.trunkMesh], new THREE.Vector3(rearX, 4, z), new THREE.Vector3(0, -1, 0));
        const span = W2 * 1.15;
        const lip = new THREE.BoxGeometry(0.075, 0.022, span, 1, 1, 24);
        const pa = lip.attributes.position;
        const h0c = tHit(0); const y0 = h0c ? h0c.point.y : 1;
        for (let i = 0; i < pa.count; i++) { const h = tHit(pa.getZ(i) * 0.98); pa.setY(i, pa.getY(i) + (h ? h.point.y - y0 : 0)); }
        lip.computeVertexNormals();
        const lipM = mesh(lip, M.carbon, { pos: [rearX - 0.01, y0 + 0.012, 0], rot: [0, 0, 0.12] });
        V.group.add(lipM); attach(tp, lipM); V.extras.lip = lipM;

        const wing = new THREE.Group();
        const af = new THREE.Shape(); af.moveTo(0.16, 0); af.quadraticCurveTo(0.02, 0.05, -0.16, 0.035); af.lineTo(-0.16, 0.012); af.quadraticCurveTo(0.02, 0.006, 0.16, 0);
        const wg = new THREE.ExtrudeGeometry(af, { depth: P.W * 0.82, bevelEnabled: false, curveSegments: 12 });
        wg.translate(0, 0, -P.W * 0.41);
        wing.add(mesh(wg, M.carbon, { pos: [0, 0.3, 0], rot: [0, 0, -0.08] }));
        for (const side of [1, -1]) {
            wing.add(mesh(new THREE.BoxGeometry(0.1, 0.3, 0.012), M.carbon, { pos: [0.02, 0.16, side * 0.42] }));
            wing.add(mesh(new THREE.BoxGeometry(0.36, 0.12, 0.008), M.carbon, { pos: [-0.01, 0.31, side * P.W * 0.41] }));
        }
        const wh = hit([V.trunkMesh], new THREE.Vector3(rearX + 0.18, 4, 0.42), new THREE.Vector3(0, -1, 0));
        wing.position.set(rearX + 0.14, (wh ? wh.point.y : y0) - 0.01, 0);
        V.group.add(wing); attach(tp, wing); V.extras.wing = wing;
    }

    // ---- interior
    buildCarInterior(V, P, { raw, A, thB, xw0, xw1, uw0, uw1, xu, ux, topF, botF, roofF });
    // ---- engine bay
    buildEngineBay(V, P, { raw, A, xw0, xb, xu, ux, topF, botF, W2 });

    addUnderglow(V, L * 0.8, P.W * 0.95);
    V.bounds = { len: L, wid: P.W, hgt: roofF((uw1 + ur1) / 2) };
    V.caps = { doors: true, hood: true, trunk: true, windows: true, interior: true, labels: { hood: P.engine === 'mid' ? 'Front Trunk' : 'Hood', trunk: P.hatch ? 'Tailgate' : P.engine === 'mid' ? 'Engine Cover' : 'Trunk' } };
    V.windowDrop = (topF(0.5) - botF(0.5)) * 0.9;
    V.beltY = B[1];
    V.applyExtra = () => applyCarOptions(V, P);
    return V;
}

function buildCarInterior(V, P, h) {
    const M = V.mats, g = new THREE.Group();
    const { raw, A, thB, xw0, ux, botF } = h;
    raw(0.5, thB, A);
    const belt = A[1], innerW = A[2] * 0.92;
    const floorY = botF(0.5) + 0.12;
    const front = P.seats.front;
    g.add(mesh(new THREE.BoxGeometry(xw0 - (P.seats.rear ?? front - 0.6) + 0.5, 0.02, innerW * 2), M.carpet, { pos: [(xw0 + (P.seats.rear ?? front - 0.6)) / 2 - 0.2, floorY, 0], shadow: false }));
    const seat = (x, z, sc = 1) => {
        const s = new THREE.Group();
        s.add(mesh(new RoundedBoxGeometry(0.5, 0.11, 0.5, 3, 0.045), M.leather, { pos: [0, 0.07, 0] }));
        s.add(mesh(new RoundedBoxGeometry(0.42, 0.04, 0.26, 2, 0.015), M.leatherDark, { pos: [0.02, 0.13, 0] }));
        for (const sd of [1, -1]) s.add(mesh(new RoundedBoxGeometry(0.46, 0.09, 0.09, 3, 0.04), M.leather, { pos: [0, 0.14, sd * 0.21] }));
        const back = new THREE.Group();
        back.add(mesh(new RoundedBoxGeometry(0.13, 0.68, 0.5, 3, 0.05), M.leather, { pos: [0, 0.34, 0] }));
        back.add(mesh(new RoundedBoxGeometry(0.03, 0.42, 0.24, 2, 0.012), M.leatherDark, { pos: [0.07, 0.3, 0] }));
        for (const sd of [1, -1]) back.add(mesh(new RoundedBoxGeometry(0.16, 0.48, 0.1, 3, 0.045), M.leather, { pos: [0.03, 0.3, sd * 0.215] }));
        back.add(mesh(new RoundedBoxGeometry(0.12, 0.16, 0.3, 3, 0.05), M.leather, { pos: [0, 0.75, 0] }));
        back.position.set(-0.23, 0.08, 0); back.rotation.z = 0.24;
        s.add(back);
        s.position.set(x, floorY, z); s.scale.setScalar(sc);
        s.traverse(o => { o.castShadow = false; });
        g.add(s);
    };
    const fs = P.seats.frontScale || 1, fz = 0.37 * Math.min(1, fs + 0.08);  // low cockpits get smaller, closer seats under the canopy
    seat(front, fz, fs); seat(front, -fz, fs);
    if (P.seats.rear !== null && P.seats.rear !== undefined) { seat(P.seats.rear, 0.38, P.seats.rearScale); seat(P.seats.rear, -0.38, P.seats.rearScale); }
    // ---- cockpit, built around where the driver's eyes are (left-hand drive)
    const { xw1, uw0, uw1, roofF } = h, dz = -fz, S = THREE.MathUtils.clamp;
    raw(uw0, Math.PI / 2, A); const baseY = A[1];               // where the windscreen meets the scuttle
    const roofAt = x => roofF(S(ux(x), uw1, P.cab[2])) - 0.05;  // underside of the roof
    let eyeX = front - 0.3 * fs, eyeY = floorY + 0.8 * fs;
    eyeY = Math.min(eyeY, roofAt(eyeX) - 0.11);                // keep the head under the roof
    const dashTop = Math.min(baseY - 0.02, eyeY - 0.2);         // and the dash low enough to see over
    const wheelX = Math.min(eyeX + 0.58, xw0 - 0.5), wheelY = Math.min(eyeY - 0.33, dashTop - 0.06);
    const dashRear = wheelX + 0.17, dashLen = Math.max(0.3, xw0 - dashRear + 0.04), dashW = innerW * 2 - 0.06;
    const dashX = dashRear + dashLen / 2, noSh = { shadow: false };
    // dashboard: a soft upper pad over a lower fascia, a stitched inlay and an ambient light line across the cabin
    g.add(mesh(new RoundedBoxGeometry(dashLen, 0.12, dashW, 4, 0.05), M.leather, { pos: [dashX, dashTop - 0.06, 0], ...noSh }));
    g.add(mesh(new RoundedBoxGeometry(0.2, 0.2, dashW - 0.04, 4, 0.06), M.leatherDark, { pos: [dashRear + 0.1, dashTop - 0.2, 0], ...noSh }));
    // scuttle under the windscreen base: closes the gap down into the engine bay (it sits below the glass line, so it hides no road)
    { const top = baseY - 0.012, bot = dashTop - 0.1, sl = Math.max(0.2, Math.min(0.45, dashLen * 0.6));
      if (top > bot + 0.02) g.add(mesh(new RoundedBoxGeometry(sl, top - bot, dashW, 3, 0.02), M.leatherDark, { pos: [xw0 + 0.04 - sl / 2, (top + bot) / 2, 0], ...noSh })); }
    g.add(mesh(new THREE.BoxGeometry(0.012, 0.03, dashW - 0.2), M.inlay, { pos: [dashRear - 0.005, dashTop - 0.13, 0], ...noSh }));
    g.add(mesh(new THREE.BoxGeometry(0.006, 0.005, dashW - 0.2), M.ambient, { pos: [dashRear - 0.012, dashTop - 0.105, 0], ...noSh }));
    // round outboard vents and twin centre vents
    const vent = (z, y) => {
        const v = new THREE.Group();
        v.add(mesh(new THREE.TorusGeometry(0.042, 0.009, 10, 28).rotateY(Math.PI / 2), M.trim));
        v.add(mesh(new THREE.CircleGeometry(0.04, 28).rotateY(-Math.PI / 2), M.gap, { pos: [0.004, 0, 0] }));
        for (const k of [-1, 0, 1]) v.add(mesh(new THREE.BoxGeometry(0.004, 0.004, 0.07), M.black, { pos: [-0.002, k * 0.016, 0] }));
        v.position.set(dashRear - 0.01, y, z); g.add(v);
    };
    vent(dz - 0.27, dashTop - 0.16); vent(-dz + 0.27, dashTop - 0.16);
    for (const z of [-0.075, 0.075]) {
        g.add(mesh(new RoundedBoxGeometry(0.02, 0.05, 0.12, 2, 0.008), M.gap, { pos: [dashRear - 0.005, dashTop - 0.17, z], ...noSh }));
        for (let k = 0; k < 4; k++) g.add(mesh(new THREE.BoxGeometry(0.006, 0.004, 0.11), M.trim, { pos: [dashRear - 0.016, dashTop - 0.185 + k * 0.011, z], ...noSh }));
    }
    // centre screen standing on the dash, turned a little toward the driver
    const scr = new THREE.Group();
    scr.add(mesh(new RoundedBoxGeometry(0.02, 0.2, 0.33, 2, 0.008), M.black));
    scr.add(mesh(new THREE.PlaneGeometry(0.31, 0.18).rotateY(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: navTex(), toneMapped: false }), { pos: [-0.011, 0, 0] }));
    scr.position.set(dashRear + 0.05, dashTop + 0.085, 0); scr.rotation.set(0.12 * Math.sign(dz), -0.2 * Math.sign(dz), 0, 'YXZ');
    scr.traverse(o => { o.castShadow = false; }); g.add(scr);
    // instrument cluster under a binnacle, read through the top of the wheel
    const cl = makeCluster((state.model && state.model.name) || 'Velonix');
    const cg = new THREE.Group();
    cg.add(mesh(new THREE.PlaneGeometry(0.44, 0.152).rotateY(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: cl.tex, toneMapped: false })));
    cg.add(mesh(new RoundedBoxGeometry(0.03, 0.18, 0.47, 2, 0.012), M.black, { pos: [0.017, 0, 0] }));
    cg.add(mesh(new RoundedBoxGeometry(0.06, 0.014, 0.48, 2, 0.006), M.leatherDark, { pos: [-0.022, 0.092, 0] }));   // slim visor
    // stands proud of the dash face, top edge level with the dash, so it reads through the top of the wheel
    cg.position.set(dashRear - 0.035, dashTop - 0.035, dz); cg.rotation.z = 0.16;
    cg.traverse(o => { o.castShadow = false; }); g.add(cg);
    V.cluster = cl;
    // steering wheel: full leather rim, three spokes, a 12 o'clock marker, carbon paddles and a column into the dash
    const sw = new THREE.Group();
    sw.add(mesh(new THREE.TorusGeometry(0.18, 0.024, 14, 56), M.leatherDark));
    sw.add(mesh(new THREE.TorusGeometry(0.18, 0.025, 8, 6, 0.16), M.core, { rot: [0, 0, Math.PI / 2 - 0.08] }));
    for (const a of [0, Math.PI, -Math.PI / 2]) sw.add(mesh(new RoundedBoxGeometry(0.15, 0.034, 0.022, 2, 0.008), M.inlay, { pos: [Math.cos(a) * 0.09, Math.sin(a) * 0.09, 0], rot: [0, 0, a] }));
    sw.add(mesh(new THREE.CylinderGeometry(0.058, 0.064, 0.045, 28).rotateX(Math.PI / 2), M.leatherDark));
    sw.add(mesh(new THREE.CircleGeometry(0.03, 24), new THREE.MeshStandardMaterial({ map: TEX.logo, metalness: 0.4, roughness: 0.3 }), { pos: [0, 0, 0.024] }));
    for (const sd of [1, -1]) sw.add(mesh(new RoundedBoxGeometry(0.03, 0.1, 0.008, 2, 0.003), M.carbon, { pos: [sd * 0.2, 0.04, -0.05] }));
    sw.add(mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.22, 16).rotateX(Math.PI / 2), M.black, { pos: [0, 0, -0.13] }));
    sw.position.set(wheelX, wheelY, dz);
    sw.rotation.set(0, -Math.PI / 2, 0); sw.rotateX(-0.36);
    sw.traverse(o => { o.castShadow = false; });
    g.add(sw); V.wheel = sw;
    // console: gear selector, glowing start button
    const knob = new THREE.Group();
    knob.add(mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.07, 16), M.black, { pos: [0, 0.035, 0] }));
    knob.add(mesh(new THREE.SphereGeometry(0.032, 20, 14), M.leatherDark, { pos: [0, 0.08, 0], scale: [1.25, 0.9, 1] }));
    knob.add(mesh(new THREE.TorusGeometry(0.03, 0.004, 8, 24).rotateX(Math.PI / 2), M.trim, { pos: [0, 0.075, 0] }));
    knob.position.set(Math.min(front + 0.4, dashRear - 0.1), floorY + 0.232, 0); g.add(knob);
    const startM = new THREE.MeshBasicMaterial({ color: '#ff2d55' });     // start button on the console, beside the selector
    g.add(mesh(new THREE.CylinderGeometry(0.02, 0.022, 0.014, 20), M.black, { pos: [knob.position.x + 0.11, floorY + 0.239, 0.0], ...noSh }));
    g.add(mesh(new THREE.TorusGeometry(0.02, 0.003, 8, 20).rotateX(Math.PI / 2), startM, { pos: [knob.position.x + 0.11, floorY + 0.247, 0.0], ...noSh }));
    // rear-view mirror at the top of the windscreen
    const rm = new THREE.Group(), ry = roofAt(xw1 - 0.1);
    rm.add(mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.08, 8), M.black, { pos: [0.02, 0.06, 0] }));
    rm.add(mesh(new RoundedBoxGeometry(0.03, 0.07, 0.25, 2, 0.012), M.black));
    rm.add(mesh(new THREE.PlaneGeometry(0.23, 0.055).rotateY(-Math.PI / 2), std({ color: '#2a3038', metalness: 1, roughness: 0.34 }), { pos: [-0.016, 0, 0] }));
    rm.position.set(xw1 - 0.14, ry - 0.1, 0); rm.rotation.y = -0.1;
    rm.traverse(o => { o.castShadow = false; }); g.add(rm);
    // a soft cabin light that only comes on in the interior view
    const lamp = new THREE.PointLight(0xffeedd, 0, 2.6, 1.6);
    lamp.position.set(eyeX + 0.35, Math.min(roofAt(eyeX + 0.35) - 0.08, eyeY + 0.15), 0); g.add(lamp);
    V.cabinLight = lamp;
    V.group.add(g); V.interior = g;
    V.interiorCam = { pos: new THREE.Vector3(eyeX, eyeY, dz), look: new THREE.Vector3(eyeX + 4, eyeY - 0.28, dz) };
}

function buildEngineBay(V, P, h) {
    const M = V.mats, g = new THREE.Group();
    const { raw, A, xw0, xb, ux, topF, botF, W2 } = h;
    const mid = P.engine === 'mid';
    const x0 = mid ? xb - 0.15 : xw0 + 0.12, x1 = mid ? -P.L / 2 + 0.45 : P.L / 2 - P.frontOH + 0.32;
    const xc = (x0 + x1) / 2, len = Math.abs(x1 - x0);
    const topY = topF(ux(xc)) - 0.1, baseY = botF(ux(xc)) + 0.2;
    const ew = W2 * 0.8;
    g.add(mesh(new RoundedBoxGeometry(len * 0.7, topY - baseY - 0.08, ew, 3, 0.04), M.engine, { pos: [xc, (topY + baseY) / 2 - 0.05, 0] }));
    const cover = mesh(new RoundedBoxGeometry(len * 0.58, 0.06, ew * 0.82, 3, 0.025), M.engineCover, { pos: [xc, topY - 0.08, 0] });
    g.add(cover);
    const lbl = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.09), new THREE.MeshBasicMaterial({ map: textTex('VELONIX', { color: '#d9d9e0' }), transparent: true }));
    lbl.rotation.x = -Math.PI / 2; lbl.rotation.z = Math.PI / 2; lbl.position.set(xc, topY - 0.048, 0); g.add(lbl);
    const core = mesh(new THREE.TorusGeometry(0.1, 0.022, 12, 40), M.core, { pos: [xc + len * 0.18, topY - 0.04, 0], rot: [Math.PI / 2, 0, 0], shadow: false });
    g.add(core); V.extras.core = core;
    for (const s of [1, -1]) {
        g.add(mesh(new THREE.CylinderGeometry(0.018, 0.018, W2 * 1.3, 12).rotateX(Math.PI / 2), M.trim, { pos: [mid ? x1 + 0.05 : x0 + 0.04, topY - 0.04, 0] }));
        g.add(mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.12, 20), M.engine, { pos: [mid ? x1 + 0.05 : x0 + 0.04, topY - 0.11, s * W2 * 0.66] }));
        g.add(mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.02, 16), new THREE.MeshStandardMaterial({ color: '#f2c200', roughness: 0.4 }), { pos: [xc - len * 0.2, topY - 0.06, s * ew * 0.55] }));
    }
    g.add(mesh(new THREE.BoxGeometry(0.06, topY - baseY - 0.05, W2 * 1.2), M.engine, { pos: [mid ? x1 + 0.12 : x1, (topY + baseY) / 2, 0] }));
    g.traverse(o => { if (o.isMesh) o.castShadow = false; });
    V.group.add(g); V.engineBay = g;
}

function applyCarOptions(V, P) {
    const M = V.mats;
    const roof = state.sel.roof;
    if (V.roofMesh) V.roofMesh.material = roof === 'black' ? M.black : roof === 'carbon' ? M.carbon : roof === 'glass' ? M.glass : M.paint;
    const trim = state.sel.trim === 'shadow';
    M.trim.color.set(trim ? '#0b0b0c' : '#e8eaee'); M.trim.metalness = trim ? 0.4 : 1; M.trim.roughness = trim ? 0.2 : 0.07;
    if (V.grilleFrames) {
        const gs = state.sel.grille;
        const gm = gs === 'black' ? M.black : gs === 'glow' ? (V.glowMat = V.glowMat || phys({ color: '#d8d8de', metalness: 1, roughness: 0.1, emissive: '#bc13fe', emissiveIntensity: 6 })) : M.chrome;
        V.grilleFrames.forEach(f => f.material = gm);
    }
    const aero = state.sel.aero;
    V.extras.lip.visible = aero === 'lip'; V.extras.wing.visible = aero === 'wing';
    V.extras.splitter.material = aero === 'none' ? M.plastic : M.carbon;
    const mc = state.sel.mirrors;
    V.mirrorCaps.forEach(c => c.material = mc === 'black' ? M.black : mc === 'carbon' ? M.carbon : M.paint);
    const laser = state.sel.headlights === 'laser';
    (V.headMats.led || []).forEach(m => m.visible = !laser);
    (V.headMats.laser || []).forEach(m => m.visible = laser);
    const ex = state.sel.exhaust;
    M.exhaust.color.set(ex === 'sport' ? '#8d8fa8' : ex === 'black' ? '#141416' : '#d9dbe0');
    M.exhaust.roughness = ex === 'black' ? 0.4 : 0.15;
    const electric = state.sel.engine === 'electric';
    V.exhausts.forEach(e => e.visible = !electric);
    const inl = state.sel.inlay;
    M.inlay.map = inl === 'alu' ? TEX.brushed : inl === 'wood' ? TEX.wood : TEX.carbon;
    M.inlay.metalness = inl === 'alu' ? 1 : inl === 'wood' ? 0 : 0.35; M.inlay.roughness = inl === 'alu' ? 0.35 : inl === 'wood' ? 0.6 : 0.3;
    M.inlay.clearcoat = inl === 'alu' ? 0 : 1; M.inlay.needsUpdate = true;
    rebuildLivery(V, P);
}

function rebuildLivery(V, P) {
    const id = state.sel.livery || 'none';
    if (V.liveryId === id) return;
    V.liveryId = id;
    (V.liveryMeshes || []).forEach(m => { m.parent.remove(m); m.geometry.dispose(); });
    V.liveryMeshes = [];
    if (id === 'none') return;
    const mat = V.liveryMat || (V.liveryMat = phys({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.03 }));
    if (mat.map) mat.map.dispose();
    mat.map = stripeTex(id); mat.needsUpdate = true;
    if (V.type === 'bike') { V.liveryMeshes = V.bikeLivery(mat); return; }
    const targets = [{ mesh: V.body, parent: V.group }, { mesh: V.hoodMesh, parent: V.parts.hood.pivot }, { mesh: V.trunkMesh, parent: V.parts.trunk.pivot }];
    if (V.roofMesh && state.sel.roof === 'body') targets.push({ mesh: V.roofMesh, parent: V.group });
    const center = new THREE.Vector3(0, 1.2, 0);
    // decal x runs nose to tail (the stripes), y across the car: up must be sideways, or the stripes come out as a
    // short band across the roof
    V.liveryMeshes = addDecal(targets, center, new THREE.Vector3(0, 1, 0), new THREE.Vector3(P.L + 0.3, 0.62, 2.0), mat, { up: new THREE.Vector3(0, 0, 1), minDot: 0.45 });
    if (id === 'rally') V.liveryMeshes.push(...rallySides(V, P));
}
const RALLY = {};
function rallySides(V, P) {
    if (!RALLY.flash) {
        RALLY.flash = [false].map(mirror => decalMat(canvasTex(1024, 128, (ctx, w, h) => {
            const g = ctx.createLinearGradient(0, 0, w, 0); g.addColorStop(0, 'rgba(217,176,60,0)'); g.addColorStop(0.18, '#d9b03c'); g.addColorStop(1, '#d9b03c');
            ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, 70); ctx.lineTo(w, 30); ctx.lineTo(w, 58); ctx.lineTo(0, 90); ctx.fill();
            ctx.fillStyle = '#f2f2f2'; ctx.beginPath(); ctx.moveTo(w * 0.1, 96); ctx.lineTo(w, 66); ctx.lineTo(w, 84); ctx.lineTo(w * 0.1, 106); ctx.fill();
            for (let i = 0; i < 6; i++) { ctx.fillStyle = `rgba(242,242,242,${0.9 - i * 0.14})`; ctx.fillRect(w * 0.05 + i * 26, 100 - i * 3, 14, 14); }
        }, { mirror }), { rough: 0.3 }));
        RALLY.num = [false].map(mirror => decalMat(canvasTex(256, 256, (ctx, w, h) => {
            ctx.fillStyle = '#f4f4f4'; ctx.beginPath(); ctx.arc(w / 2, h / 2, 118, 0, Math.PI * 2); ctx.fill();
            ctx.lineWidth = 10; ctx.strokeStyle = '#d9b03c'; ctx.stroke();
            ctx.fillStyle = '#101114'; ctx.font = '800 132px Orbitron, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('07', w / 2, h / 2 + 6);
        }, { mirror }), { rough: 0.3 }));
    }
    const out = [], [axF, axR] = [P.L / 2 - P.frontOH, P.L / 2 - P.frontOH - P.wheelbase], arch = P.tireR + 0.06;
    for (const side of [1, -1]) {
        const doors = (V.doorMeshes || []).filter(d => d.side === side);
        const T = [{ mesh: V.body, parent: V.group }, ...doors.map(d => ({ mesh: d.mesh, parent: d.pivot }))];
        const dir = new THREE.Vector3(0, 0, side), up = new THREE.Vector3(0, 1, 0), mi = 0;  // projecting from each side already keeps the art the right way round
        const xc = (axF + axR) / 2, len = axF - axR - arch * 2, yc = P.tireR + 0.2;
        const h0 = hit(T.map(t => t.mesh), new THREE.Vector3(xc, yc, side * 3), new THREE.Vector3(0, 0, -side));
        if (h0) out.push(...addDecal(T, h0.point, dir, new THREE.Vector3(len, 0.34, 1.2), RALLY.flash[mi], { up, minDot: 0.3 }));
        const d0 = doors.find(d => d.k === 0);
        if (d0) {
            const xd = (P.doors[0].x0 + P.doors[0].x1) / 2, h1 = hit([d0.mesh], new THREE.Vector3(xd, P.tireR + 0.5, side * 3), new THREE.Vector3(0, 0, -side));
            if (h1) out.push(...addDecal([{ mesh: d0.mesh, parent: d0.pivot }], h1.point, dir, new THREE.Vector3(0.36, 0.36, 0.8), RALLY.num[mi], { up, minDot: 0.3 }));
        }
    }
    out.forEach(m => { m.renderOrder = 4; });
    return out;
}

// ==========================================
// 10. OTHER VEHICLES (bike / truck / bus)
// ==========================================

// Vertical loft: rounded-rectangle plan sections stacked bottom to top. Columns walk the outline
// (front face, corner, side at absolute x, corner, back face) so side features get crisp vertical edges.
function vLoft(def) {
    const { yList, sec, top, bot } = def;
    const rTop = def.rTop || 0.2, rBot = def.rBot || 0.05;
    const nF = 10, nC = 8;
    const sideX = sampleList(def.xMin, def.xMax, Math.round((def.xMax - def.xMin) / (def.step || 0.05)), def.xBreaks || [], def.gap || 0);
    // -z half runs front -> back, +z half runs back -> front, ending at the front centre
    const half = s => {
        const seq = [];
        for (let i = 0; i <= nF; i++) seq.push({ t: 'F', s, f: i / nF });
        for (let i = 1; i <= nC; i++) seq.push({ t: 'CF', s, a: i / nC * Math.PI / 2 });
        for (let i = sideX.length - 1; i >= 0; i--) seq.push({ t: 'S', s, x: sideX[i] });
        for (let i = nC - 1; i >= 1; i--) seq.push({ t: 'CB', s, a: i / nC * Math.PI / 2 });
        for (let i = nF; i >= 0; i--) seq.push({ t: 'B', s, f: i / nF });
        return seq;
    };
    const cols = [...half(-1), ...half(1).reverse().slice(1)];
    const rowSec = y => {
        const S = { ...sec(y) };
        let d = 0;
        if (top - y < rTop) d = rTop - Math.sqrt(Math.max(0, rTop * rTop - (rTop - (top - y)) ** 2));
        else if (y - bot < rBot) d = rBot - Math.sqrt(Math.max(0, rBot * rBot - (rBot - (y - bot)) ** 2));
        S.xf -= d; S.xb += d; S.b -= d; S.rc = Math.max(0.01, S.rc - d * 0.5);
        return S;
    };
    const pt = (y, c, S, out, arch = true) => {
        const { xf, xb, b, rc } = S;
        let x, z;
        if (c.t === 'F') { x = xf; z = c.s * c.f * (b - rc); }
        else if (c.t === 'CF') { x = xf - rc + rc * Math.cos(c.a); z = c.s * (b - rc + rc * Math.sin(c.a)); }
        else if (c.t === 'S') { x = clamp(c.x, xb + rc, xf - rc); z = c.s * b; }
        else if (c.t === 'CB') { x = xb + rc - rc * Math.cos(c.a); z = c.s * (b - rc + rc * Math.sin(c.a)); }
        else { x = xb; z = c.s * c.f * (b - rc); }
        let yy = y;
        if (arch) for (const a of def.arches || []) {
            const dx = x - a.x;
            if (Math.abs(dx) < a.R) { const yA = a.y + Math.sqrt(a.R * a.R - dx * dx); if (yy < yA) yy += (yA - yy) * smooth(a.zIn - 0.05, a.zIn, Math.abs(z)); }
        }
        out[0] = x; out[1] = yy; out[2] = z;
        return out;
    };
    const ny = yList.length, nv = cols.length;
    const pos = new Float32Array(ny * nv * 3), uv = new Float32Array(ny * nv * 2), tmp = [0, 0, 0];
    for (let i = 0; i < ny; i++) {
        const S = rowSec(yList[i]);
        for (let j = 0; j < nv; j++) {
            pt(yList[i], cols[j], S, tmp);
            const k = i * nv + j;
            pos[k * 3] = tmp[0]; pos[k * 3 + 1] = tmp[1]; pos[k * 3 + 2] = tmp[2];
            uv[k * 2] = cols[j].t === 'S' ? tmp[0] : tmp[2]; uv[k * 2 + 1] = yList[i];
        }
    }
    const full = gridGeometry(pos, uv, ny, nv);
    const p0 = [0, 0, 0], p1 = [0, 0, 0];
    const faceOf = t => t === 'S' ? 'side' : (t === 'F' || t === 'CF') ? 'front' : 'back';
    const patches = splitGrid(full, ny, nv, (i, j) => {
        const yc = (yList[i] + yList[i + 1]) / 2, S = rowSec(yc);
        pt(yc, cols[j], S, p0, false); pt(yc, cols[j + 1], S, p1, false);
        const fa = faceOf(cols[j].t), fb = faceOf(cols[j + 1].t);
        const face = fa === fb ? fa : (fa === 'side' ? fb : fa);
        return def.classify({ y: yc, x: (p0[0] + p1[0]) / 2, z: (p0[2] + p1[2]) / 2, face, side: cols[j].s });
    });
    // flat roof cap
    const S = rowSec(top);
    const capGeo = new THREE.ShapeGeometry(roundedRectShapeXZ(S.xf, S.xb, S.b, S.rc), 12);
    capGeo.rotateX(Math.PI / 2); capGeo.translate(0, top, 0);
    const idx = capGeo.index.array;
    for (let i = 0; i < idx.length; i += 3) { const t = idx[i]; idx[i] = idx[i + 2]; idx[i + 2] = t; }
    capGeo.computeVertexNormals();
    return { patches, capGeo };
}
function roundedRectShapeXZ(xf, xb, b, rc) {
    const s = new THREE.Shape();
    s.moveTo(xb + rc, -b); s.lineTo(xf - rc, -b); s.quadraticCurveTo(xf, -b, xf, -b + rc);
    s.lineTo(xf, b - rc); s.quadraticCurveTo(xf, b, xf - rc, b);
    s.lineTo(xb + rc, b); s.quadraticCurveTo(xb, b, xb, b - rc);
    s.lineTo(xb, -b + rc); s.quadraticCurveTo(xb, -b, xb + rc, -b);
    return s;
}

function stripeBarsTex(chrome) {
    return canvasTex(64, 128, (ctx, w, h) => {
        ctx.fillStyle = '#050505'; ctx.fillRect(0, 0, w, h);
        const g = ctx.createLinearGradient(0, 0, 0, 34);
        g.addColorStop(0, chrome ? '#ffffff' : '#3a3a40'); g.addColorStop(0.5, chrome ? '#8a8d93' : '#16161a'); g.addColorStop(1, chrome ? '#d8dade' : '#2a2a2e');
        ctx.fillStyle = g; ctx.fillRect(0, 0, w, 34);
    }, { repeat: [1, 1] });
}
function signTex(text) {
    return canvasTex(1024, 128, (ctx, w, h) => {
        ctx.fillStyle = '#030303'; ctx.fillRect(0, 0, w, h);
        let fs = 60; ctx.font = `800 ${fs}px Orbitron, sans-serif`;
        while (ctx.measureText(text).width > w * 0.92 && fs > 20) { fs -= 2; ctx.font = `800 ${fs}px Orbitron, sans-serif`; }
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillStyle = '#ff9a1e'; ctx.shadowColor = '#ff9a1e'; ctx.shadowBlur = 10;
        ctx.fillText(text, w / 2, h / 2 + 3);
        ctx.shadowBlur = 0; ctx.fillStyle = 'rgba(0,0,0,0.55)';
        for (let x = 0; x < w; x += 6) ctx.fillRect(x, 0, 2, h);
        for (let y = 0; y < h; y += 6) ctx.fillRect(0, y, w, 2);
    });
}
function planeLight(V, w, h, pos, rotY, kind, mirror, tail, parent) {
    const map = tail ? taillightTex(kind, false, mirror) : headlightTex(kind, false, mirror, false);
    const em = tail ? taillightTex(kind, true, mirror) : headlightTex(kind, true, mirror, false);
    const mat = decalMat(map, { emissiveMap: em, emissive: tail ? '#ff1a1a' : '#e8f2ff' });
    const m = mesh(new THREE.PlaneGeometry(w, h), mat, { pos, rot: [0, rotY, 0], shadow: false });
    (parent || V.group).add(m);
    (tail ? V.lightsTail : V.lightsHead).push(mat);
    return m;
}
function addSpot(V, pos, target, parent) {
    const spot = new THREE.SpotLight(0xeaf2ff, 0, 40, 0.45, 0.6, 1.2);
    spot.position.copy(pos); spot.target.position.copy(target);
    (parent || V.group).add(spot, spot.target); V.spots.push(spot);
}
function seatMesh(M, sc = 1) {
    const s = new THREE.Group();
    s.add(mesh(new RoundedBoxGeometry(0.5, 0.12, 0.5, 2, 0.045), M.leather, { pos: [0, 0.07, 0], shadow: false }));
    s.add(mesh(new RoundedBoxGeometry(0.12, 0.72, 0.5, 2, 0.05), M.leather, { pos: [-0.23, 0.42, 0], rot: [0, 0, 0.2], shadow: false }));
    s.add(mesh(new RoundedBoxGeometry(0.03, 0.42, 0.26, 2, 0.012), M.leatherDark, { pos: [-0.155, 0.4, 0], rot: [0, 0, 0.2], shadow: false }));
    s.scale.setScalar(sc);
    return s;
}
function steeringWheel(M, r = 0.18) {
    const sw = new THREE.Group();
    sw.add(mesh(new THREE.TorusGeometry(r, r * 0.12, 12, 48), M.leatherDark, { shadow: false }));
    for (const a of [0, Math.PI, -Math.PI / 2]) sw.add(mesh(new THREE.BoxGeometry(r * 0.95, r * 0.16, 0.02), M.inlay, { pos: [Math.cos(a) * r * 0.47, Math.sin(a) * r * 0.47, 0], rot: [0, 0, a], shadow: false }));
    sw.add(mesh(new THREE.CylinderGeometry(r * 0.3, r * 0.33, 0.04, 24).rotateX(Math.PI / 2), M.leatherDark, { shadow: false }));
    return sw;
}

// ---------------- TRUCK ----------------
function buildTruck() {
    const V = newVehicle('truck');
    const M = V.mats;
    M.grille = std({ map: stripeBarsTex(true), metalness: 0.8, roughness: 0.25 });
    M.grille.map.repeat.set(1, 1 / 0.09);
    const B = 1.24, top = 3.85, bot = 1.15;
    const sec = y => ({ xf: 2.95 - Math.max(0, y - 2.35) * 0.13, xb: 0.55, b: B, rc: 0.17 });
    const door = { x0: 2.66, x1: 1.82, y0: 1.3, y1: 3.42 }, G = 0.006;
    const win = { x0: 2.58, x1: 1.92, y0: 2.5, y1: 3.33 };
    const yList = sampleList(bot, top, 70, [door.y0, door.y1, win.y0, win.y1, win.y0 + 0.03, win.y1 - 0.03, 1.45, 2.3, 2.36, 2.42, 3.4, 3.47, 2.75, 3.15], G, [top - 0.002, top - 0.01, top - 0.03, top - 0.06, top - 0.1]);
    const cab = vLoft({
        yList, sec, top, bot, rTop: 0.22, rBot: 0.04, xMin: 0.55, xMax: 2.95, step: 0.04,
        xBreaks: [door.x0, door.x1, win.x0, win.x1, win.x0 - 0.03, win.x1 + 0.03, 0.8, 1.3], gap: G,
        classify: c => {
            const { x, y, z, face, side } = c, sk = side > 0 ? 'R' : 'L';
            if (face === 'front') {
                if (y > 2.42 && y < 3.4) return 'glass';
                if ((y > 2.36 && y < 2.42) || (y > 3.4 && y < 3.47)) return 'black';
                if (y > 1.45 && y < 2.3 && Math.abs(z) < 0.95) return 'grille';
                if (y < 1.45) return 'accent';
                return 'paint';
            }
            if (face === 'side') {
                if (x < door.x0 - G && x > door.x1 + G && y > door.y0 + G && y < door.y1 - G) {
                    if (x < win.x0 && x > win.x1 && y > win.y0 && y < win.y1)
                        return `door${sk}:` + ((x < win.x0 - 0.03 && x > win.x1 + 0.03 && y > win.y0 + 0.03 && y < win.y1 - 0.03) ? 'glass' : 'black');
                    return `door${sk}`;
                }
                if (x < door.x0 + G && x > door.x1 - G && y > door.y0 - G && y < door.y1 + G) return 'gap';
                if (x > 0.8 && x < 1.3 && y > 2.75 && y < 3.15) return 'glass';
                if (y < 1.45) return 'accent';
            }
            return 'paint';
        }
    });
    const P = cab.patches;
    const parts = [];
    const add = (geo, mat, o) => { const m = mesh(geo, mat, o); V.group.add(m); parts.push(m); return m; };
    add(P.paint, M.paint); add(P.paint, M.inner, { shadow: false });
    if (P.accent) { add(P.accent, M.accent); add(P.accent, M.inner, { shadow: false }); }
    if (P.glass) add(P.glass, M.glass, { shadow: false });
    if (P.black) add(P.black, M.black);
    if (P.grille) add(P.grille, M.grille);
    if (P.gap) add(P.gap, M.gap, { shadow: false });
    add(cab.capGeo, M.paint);
    // doors
    for (const side of [1, -1]) {
        const sk = side > 0 ? 'R' : 'L', key = 'door' + sk;
        const pivot = addPart(V, key, new THREE.Vector3(door.x0, 2, side * B), 'y', side * 1.15, { group: 'doors' });
        if (P[key]) { attach(pivot, mesh(P[key], M.paint)); attach(pivot, mesh(P[key], M.doorCard, { shadow: false })); }
        if (P[key + ':black']) attach(pivot, mesh(P[key + ':black'], M.black));
        if (P[key + ':glass']) { const g = attach(pivot, mesh(P[key + ':glass'], M.glass.clone(), { shadow: false })); g.position.z -= side * 0.025; g.userData.baseY = g.position.y; V.parts[key].glass = g; }
        const mg = new THREE.Group();
        mg.add(mesh(new THREE.BoxGeometry(0.06, 0.06, 0.32), M.black, { pos: [0, 0, side * 0.16] }));
        mg.add(mesh(new RoundedBoxGeometry(0.1, 0.42, 0.22, 2, 0.03), M.black, { pos: [0.02, -0.12, side * 0.36] }));
        mg.add(mesh(new THREE.PlaneGeometry(0.18, 0.36), M.mirrorGlass, { pos: [-0.032, -0.12, side * 0.36], rot: [0, -Math.PI / 2, 0], shadow: false }));
        mg.position.set(door.x0 - 0.05, 3.05, side * B);
        attach(pivot, mg);
        parts.push(pivot);
    }
    // sun visor, roof marker lights, badges, wipers
    add(new RoundedBoxGeometry(0.28, 0.06, 2.2, 2, 0.02), M.black, { pos: [sec(3.5).xf + 0.08, 3.5, 0], rot: [0, 0, -0.15] });
    V.extras.lightbar = new THREE.Group();
    M.amber = std({ color: '#ffb347', emissive: '#ff9a1e', emissiveIntensity: 0 });
    for (let i = -2; i <= 2; i++) V.extras.lightbar.add(mesh(new RoundedBoxGeometry(0.1, 0.07, 0.2, 2, 0.02), M.amber, { pos: [sec(3.8).xf - 0.1, top + 0.03, i * 0.42] }));
    V.group.add(V.extras.lightbar); parts.push(V.extras.lightbar);
    V.lightsAmber = [M.amber];
    add(new THREE.PlaneGeometry(0.22, 0.22), std({ map: TEX.logo, metalness: 0.5, roughness: 0.3, transparent: true }), { pos: [sec(2.2).xf + 0.012, 2.2, 0], rot: [0, Math.PI / 2, 0], shadow: false });
    add(new THREE.PlaneGeometry(1.0, 0.16), std({ map: textTex('VELONIX', { color: '#e9e9ef' }), transparent: true, metalness: 0.6, roughness: 0.3 }), { pos: [sec(1.5).xf + 0.012, 1.3, 0], rot: [0, Math.PI / 2, 0], shadow: false });
    for (const z of [-0.5, 0.45]) add(new THREE.BoxGeometry(0.03, 0.02, 0.85), M.black, { pos: [sec(2.45).xf + 0.03, 2.47, z], rot: [0.12, 0, 0], shadow: false });
    // cab interior
    const intr = new THREE.Group();
    intr.add(mesh(new THREE.BoxGeometry(2.3, 0.04, 2.35), M.carpet, { pos: [1.75, 1.32, 0], shadow: false }));
    for (const z of [-0.62, 0.62]) { const st = seatMesh(M, 1.05); st.position.set(1.95, 1.34, z); intr.add(st); }
    intr.add(mesh(new RoundedBoxGeometry(0.45, 0.32, 2.3, 3, 0.06), M.leather, { pos: [2.66, 2.18, 0], shadow: false }));
    intr.add(mesh(new THREE.PlaneGeometry(0.5, 0.12), M.screen, { pos: [2.42, 2.42, -0.55], rot: [0, -Math.PI / 2, 0], shadow: false }));
    intr.add(mesh(new THREE.BoxGeometry(0.01, 0.01, 2.2), M.ambient, { pos: [2.43, 2.34, 0], shadow: false }));
    const sw = steeringWheel(M, 0.24); sw.position.set(2.32, 2.25, -0.62); sw.rotation.set(0, -Math.PI / 2, 0); sw.rotateX(-0.95); intr.add(sw);
    intr.add(mesh(new RoundedBoxGeometry(0.75, 0.2, 2.3, 3, 0.06), M.leather, { pos: [0.95, 1.85, 0], shadow: false }));
    intr.add(mesh(new THREE.BoxGeometry(0.02, 0.02, 2.25), M.ambient, { pos: [0.62, 3.6, 0], shadow: false }));
    V.group.add(intr); parts.push(intr);
    // the whole cab tilts forward on a hinge at its front bottom edge
    const cabPivot = addPart(V, 'hood', new THREE.Vector3(2.9, 1.0, 0), 'z', -0.9);
    for (const o of parts) cabPivot.attach(o);
    cabPivot.traverse(o => { if (o.isMesh) o.userData.part = 'hood'; });
    for (const k of ['doorR', 'doorL']) V.parts[k].pivot.traverse(o => { if (o.isMesh) o.userData.part = k; });

    // chassis & running gear
    const ch = V.group;
    for (const z of [-0.43, 0.43]) ch.add(mesh(new THREE.BoxGeometry(6.5, 0.28, 0.09), M.plastic, { pos: [-0.35, 0.98, z] }));
    ch.add(mesh(new RoundedBoxGeometry(0.42, 0.5, 2.48, 3, 0.08), M.accent, { pos: [2.82, 0.88, 0] }));
    ch.add(mesh(new THREE.BoxGeometry(0.3, 0.1, 2.3), M.black, { pos: [2.86, 0.6, 0] }));
    for (const side of [1, -1]) {
        planeLight(V, 0.5, 0.2, [3.035, 0.98, side * 0.82], Math.PI / 2, 'suv', side < 0, false);
        addSpot(V, new THREE.Vector3(3.1, 0.98, side * 0.82), new THREE.Vector3(12, 0, side * 1.2));
        planeLight(V, 0.34, 0.16, [-3.62, 0.86, side * 1.0], -Math.PI / 2, 'coupe', side > 0, true);
        ch.add(mesh(new THREE.BoxGeometry(0.5, 0.05, 0.3), M.chrome, { pos: [2.25, 0.62, side * 1.1] }));
        ch.add(mesh(new THREE.BoxGeometry(0.5, 0.05, 0.3), M.chrome, { pos: [2.25, 0.92, side * 1.1] }));
        ch.add(mesh(new THREE.BoxGeometry(0.06, 0.4, 0.3), M.plastic, { pos: [2.0, 0.78, side * 1.1] }));
        ch.add(mesh(new THREE.CylinderGeometry(0.31, 0.31, 1.3, 40).rotateZ(Math.PI / 2), M.chrome, { pos: [0.6, 0.72, side * 0.9] }));
        for (const dx of [-0.45, 0.45]) ch.add(mesh(new THREE.TorusGeometry(0.315, 0.012, 8, 40).rotateY(Math.PI / 2), M.black, { pos: [0.6 + dx, 0.72, side * 0.9] }));
        ch.add(mesh(new RoundedBoxGeometry(2.25, 0.04, 0.72, 2, 0.015), M.plastic, { pos: [-2.25, 1.18, side * 0.82] }));
        ch.add(mesh(new THREE.BoxGeometry(0.02, 0.5, 0.6), M.rubber, { pos: [-3.3, 0.85, side * 0.82] }));
        ch.add(mesh(new THREE.BoxGeometry(0.02, 0.45, 0.4), M.rubber, { pos: [1.5, 0.7, side * 1.0] }));
    }
    V.extras.stacks = new THREE.Group();
    for (const side of [1, -1]) {
        V.extras.stacks.add(mesh(new THREE.CylinderGeometry(0.085, 0.085, 2.9, 24), M.exhaust, { pos: [0.4, 2.55, side * 1.02] }));
        V.extras.stacks.add(mesh(new THREE.CylinderGeometry(0.115, 0.115, 1.1, 24, 1, true, side > 0 ? Math.PI : 0, Math.PI), M.exhaust, { pos: [0.4, 2.0, side * 1.02] }));
    }
    ch.add(V.extras.stacks);
    ch.add(mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.08, 40), M.plastic, { pos: [-2.25, 1.28, 0] }));
    ch.add(mesh(new THREE.BoxGeometry(1.1, 0.04, 1.5), std({ color: '#2a2b2e', metalness: 0.8, roughness: 0.5 }), { pos: [-0.2, 1.22, 0] }));
    // engine under the cab (revealed when the cab tilts)
    const eng = new THREE.Group();
    eng.add(mesh(new RoundedBoxGeometry(1.25, 0.7, 0.75, 3, 0.06), M.engine, { pos: [2.0, 0.82, 0] }));
    eng.add(mesh(new RoundedBoxGeometry(1.0, 0.08, 0.6, 2, 0.03), M.engineCover, { pos: [2.0, 1.2, 0] }));
    const core = mesh(new THREE.TorusGeometry(0.16, 0.035, 12, 40), M.core, { pos: [2.0, 1.26, 0], rot: [Math.PI / 2, 0, 0], shadow: false });
    eng.add(core); V.extras.core = core;
    ch.add(eng);

    // wheels: steer axle + tandem drive axles with duals
    const R = 0.535;
    for (const side of [1, -1]) {
        addWheelSlot(V, 2.2, R, side * 1.02, true, side);
        for (const x of [-1.55, -2.95]) { addWheelSlot(V, x, R, side * 0.95, false, side, { dual: 'outer' }); addWheelSlot(V, x, R, side * 0.62, false, side, { dual: 'inner' }); }
    }
    V.wheelSpec = s => ({ R, rimR: 0.286, W: 0.3, design: state.sel.wheel, hubR: 0.13, lugs: 10, concave: s.front ? 0.03 : s.dual === 'outer' ? 0.1 : 0.02, brake: false, spokeDepth: 0.012, seg: 64 });
    V.clickables = []; V.group.traverse(o => { if (o.userData.part) V.clickables.push(o); });
    addUnderglow(V, 6.5, 2.3);
    V.caps = { doors: true, hood: true, windows: true, labels: { hood: 'Tilt Cab', drive: 'Roll Wheels' } };
    V.interiorCam = { pos: new THREE.Vector3(1.8, 2.95, -0.62), look: new THREE.Vector3(6, 1.9, -0.5) };
    V.interiorLabel = 'Cab';
    V.windowDrop = 1.7;
    V.applyExtra = () => {
        const shadow = state.sel.trim === 'shadow';
        if (V.grilleChrome !== !shadow) {
            V.grilleChrome = !shadow;
            if (M.grille.map) M.grille.map.dispose();
            M.grille.map = stripeBarsTex(!shadow); M.grille.map.repeat.set(1, 1 / 0.09); M.grille.needsUpdate = true;
        }
        const st = state.sel.stacks;
        V.extras.stacks.visible = st !== 'none' && state.sel.engine !== 'electric';
        M.exhaust.color.set(st === 'black' ? '#141416' : '#d9dbe0'); M.exhaust.roughness = st === 'black' ? 0.4 : 0.12;
        M.chrome.color.set(shadow ? '#1a1a1d' : '#e8eaee');
        V.extras.lightbar.visible = state.sel.lightbar === 'on';
    };
    return V;
}

// ---------------- COACH ----------------
function buildBus() {
    const V = newVehicle('bus');
    const M = V.mats;
    const B = 1.275, top = 3.55, bot = 0.32, G = 0.006;
    const sec = y => ({ xf: 5.5 - Math.max(0, y - 1.15) * 0.07, xb: -5.5 + Math.max(0, y - 2.9) * 0.06, b: B, rc: 0.24 });
    const axles = [3.75, -2.35, -3.7];
    const arches = axles.map(x => ({ x, y: 0.52, R: 0.575, zIn: 0.62 }));
    const doors = [{ x0: 4.25, x1: 3.1 }, { x0: 0.7, x1: -0.35 }];
    const bays = [{ x0: 2.95, x1: 1.0 }, { x0: -0.5, x1: -1.7 }];
    const bayY = [0.62, 1.42];
    const pillars = []; for (let x = 2.95; x > -5.3; x -= 1.32) pillars.push(x);
    const yList = sampleList(bot, top, 80, [bayY[0], bayY[1], 1.72, 1.76, 3.11, 3.15, 3.17, 1.25, 3.18, 3.24, 3.46, 1.55, 1.65, 0.6, 1.4, 2.25, 3.2], G, [top - 0.005, top - 0.02, top - 0.05, top - 0.1, top - 0.16]);
    const xBreaks = [...doors.flatMap(d => [d.x0, d.x1]), ...bays.flatMap(b => [b.x0, b.x1]), ...pillars.flatMap(p => [p, p - 0.08]), 3.0, -5.2, 5.2];
    const lo = vLoft({
        yList, sec, top, bot, rTop: 0.3, rBot: 0.08, xMin: -5.5, xMax: 5.5, step: 0.06, xBreaks, gap: G, arches,
        classify: c => {
            const { x, y, z, face, side } = c, sk = side > 0 ? 'R' : 'L';
            if (face === 'front') {
                if (y > 1.25 && y < 3.18) return Math.abs(z) < 0.025 ? 'black' : 'glass';
                if (y > 3.24 && y < 3.46 && Math.abs(z) < 0.9) return 'sign';
                if (y < 0.6) return 'accent';
                return 'paint';
            }
            if (face === 'back') {
                if (y > 2.25 && y < 3.2 && Math.abs(z) < 1.0) return 'glass';
                if (y < 0.6) return 'accent';
                return 'paint';
            }
            if (side > 0) for (const d of doors) if (x < d.x0 && x > d.x1 && y < 3.17) return null;
            for (let k = 0; k < bays.length; k++) {
                const b = bays[k];
                if (x < b.x0 - G && x > b.x1 + G && y > bayY[0] + G && y < bayY[1] - G) return `bay${k}${sk}`;
                if (x < b.x0 + G && x > b.x1 - G && y > bayY[0] - G && y < bayY[1] + G) return 'gap';
            }
            if (y > 1.72 && y < 3.15 && x < 3.0 && x > -5.2) {
                if (y < 1.76 || y > 3.11) return 'black';
                if (pillars.some(p => x < p && x > p - 0.08)) return 'black';
                return 'glass';
            }
            if (side < 0 && x > 3.0 && x < 5.2 && y > 1.4 && y < 3.15) return 'glass';
            if (side > 0 && x > 4.25 && x < 5.2 && y > 1.4 && y < 3.15) return 'glass';
            if ((y > 1.55 && y < 1.65) || y < 0.6) return 'accent';
            return 'paint';
        }
    });
    const P = lo.patches;
    const add = (geo, mat, o) => { const m = mesh(geo, mat, o); V.group.add(m); return m; };
    add(P.paint, M.paint); add(P.paint, M.inner, { shadow: false });
    add(P.accent, M.accent);
    add(P.glass, M.glass, { shadow: false }); add(P.black, M.black); add(P.gap, M.gap, { shadow: false });
    add(lo.capGeo, M.paint);
    const sMap = signTex('VELONIX  TRANSIT  ·  42  CITY LOOP');
    sMap.wrapS = sMap.wrapT = THREE.ClampToEdgeWrapping; sMap.repeat.set(-1 / 1.8, 1 / 0.22); sMap.offset.set(0.5, -3.24 / 0.22);
    M.sign = new THREE.MeshBasicMaterial({ map: sMap, color: new THREE.Color(1.6, 1.6, 1.6) });
    add(P.sign, M.sign, { shadow: false });
    // luggage bays (hinged at the top edge, swing up)
    bays.forEach((b, k) => {
        for (const side of [1, -1]) {
            const key = `bay${k}${side > 0 ? 'R' : 'L'}`;
            if (!P[key]) continue;
            const pivot = addPart(V, key, new THREE.Vector3((b.x0 + b.x1) / 2, bayY[1], side * B), 'x', -side * 1.25, { group: 'trunk' });
            attach(pivot, mesh(P[key], M.paint)).userData.part = key;
            attach(pivot, mesh(P[key], M.inner, { shadow: false }));
        }
    });
    // passenger doors: two glazed leaves that push out, then slide apart
    doors.forEach((d, k) => {
        const key = 'pdoor' + k, w = (d.x0 - d.x1) / 2 - 0.01, cx = (d.x0 + d.x1) / 2, h = 2.72;
        const leaves = [];
        for (const s of [1, -1]) {
            const lf = new THREE.Group();
            lf.add(mesh(new RoundedBoxGeometry(w, h, 0.05, 2, 0.02), M.black));
            lf.add(mesh(new THREE.PlaneGeometry(w - 0.1, h - 0.5), M.glass, { pos: [0, 0.12, 0.03], shadow: false }));
            lf.add(mesh(new THREE.BoxGeometry(w - 0.12, 0.03, 0.02), M.chrome, { pos: [0, -0.3, 0.035] }));
            lf.traverse(o => { o.userData.part = key; });
            lf.position.set(cx + s * w / 2, 0.45 + h / 2, B - 0.02);
            V.group.add(lf); leaves.push({ lf, s, x: lf.position.x });
        }
        V.parts[key] = { group: 'doors', cur: 0, target: 0, kind: 'fn', fn: e => {
            const out = Math.min(1, e * 2) * 0.1, along = Math.max(0, e * 2 - 1) * (w - 0.04);
            for (const L of leaves) { L.lf.position.z = B - 0.02 + out; L.lf.position.x = L.x + L.s * along; }
        } };
        V.group.add(mesh(new THREE.BoxGeometry(d.x0 - d.x1, 0.04, 0.6), M.plastic, { pos: [cx, 0.5, B - 0.35] }));
        V.group.add(mesh(new THREE.BoxGeometry(d.x0 - d.x1, 0.04, 0.6), M.plastic, { pos: [cx, 0.85, B - 0.55] }));
    });
    // lights
    for (const side of [1, -1]) {
        planeLight(V, 0.55, 0.2, [5.505, 0.98, side * 0.82], Math.PI / 2, 'suv', side < 0, false);
        addSpot(V, new THREE.Vector3(5.6, 0.98, side * 0.82), new THREE.Vector3(15, 0, side * 1.3));
        planeLight(V, 0.36, 0.18, [-5.505, 1.05, side * 0.95], -Math.PI / 2, 'coupe', side > 0, true);
        planeLight(V, 0.36, 0.18, [-5.505, 3.0 - 0.0, side * 0.95], -Math.PI / 2, 'hyper', side > 0, true);
    }
    add(new THREE.PlaneGeometry(0.3, 0.3), std({ map: TEX.logo, metalness: 0.5, roughness: 0.3, transparent: true }), { pos: [5.506, 0.72, 0], rot: [0, Math.PI / 2, 0], shadow: false });
    // rabbit-ear mirrors, wipers, roof A/C pod
    for (const side of [1, -1]) {
        const c = new THREE.CatmullRomCurve3([new THREE.Vector3(5.3, 3.1, side * 1.15), new THREE.Vector3(5.75, 3.2, side * 1.25), new THREE.Vector3(5.95, 2.75, side * 1.3)]);
        add(new THREE.TubeGeometry(c, 20, 0.025, 8), M.black);
        add(new RoundedBoxGeometry(0.12, 0.42, 0.24, 2, 0.04), M.black, { pos: [5.95, 2.55, side * 1.3] });
        add(new THREE.PlaneGeometry(0.2, 0.36), M.mirrorGlass, { pos: [5.885, 2.55, side * 1.3], rot: [0, -Math.PI / 2, 0], shadow: false });
    }
    for (const z of [-0.6, 0.6]) add(new THREE.BoxGeometry(0.03, 0.02, 1.0), M.black, { pos: [sec(1.32).xf + 0.03, 1.32, z], rot: [0.3, 0, 0], shadow: false });
    add(new RoundedBoxGeometry(2.4, 0.26, 1.7, 3, 0.08), M.paint, { pos: [-1.6, top + 0.1, 0] });
    add(new RoundedBoxGeometry(0.6, 0.06, 0.6, 2, 0.02), M.black, { pos: [1.5, top + 0.02, 0] });
    // interior: high-deck rows of seats
    const intr = new THREE.Group();
    intr.add(mesh(new THREE.BoxGeometry(9.0, 0.04, 2.45), M.carpet, { pos: [-0.8, 1.28, 0], shadow: false }));
    const cushion = new RoundedBoxGeometry(0.46, 0.12, 0.44, 2, 0.04), backG = new RoundedBoxGeometry(0.1, 0.62, 0.44, 2, 0.04);
    const seatsX = []; for (let x = 2.75; x > -5.0; x -= 0.82) seatsX.push(x);
    const n = seatsX.length * 4;
    const ic = new THREE.InstancedMesh(cushion, M.leather, n), ib = new THREE.InstancedMesh(backG, M.leather, n);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, 0.18)), one = new THREE.Vector3(1, 1, 1);
    let k = 0;
    for (const x of seatsX) for (const z of [-0.88, -0.42, 0.42, 0.88]) {
        m4.makeTranslation(x, 1.52, z); ic.setMatrixAt(k, m4);
        m4.compose(new THREE.Vector3(x - 0.24, 1.82, z), q, one); ib.setMatrixAt(k, m4); k++;
    }
    intr.add(ic, ib);
    for (const z of [1.12, -1.12]) intr.add(mesh(new THREE.BoxGeometry(10, 0.012, 0.012), M.ambient, { pos: [-0.5, 3.25, z], shadow: false }));
    const ds = seatMesh(M, 1.05); ds.position.set(4.5, 0.75, -0.72); intr.add(ds);
    intr.add(mesh(new RoundedBoxGeometry(0.5, 0.35, 2.3, 3, 0.06), M.leather, { pos: [5.15, 1.15, 0], shadow: false }));
    const sw = steeringWheel(M, 0.25); sw.position.set(4.88, 1.42, -0.72); sw.rotation.set(0, -Math.PI / 2, 0); sw.rotateX(-1.05); intr.add(sw);
    intr.add(mesh(new THREE.PlaneGeometry(0.5, 0.12), M.screen, { pos: [4.98, 1.45, -0.2], rot: [0, -Math.PI / 2, 0], shadow: false }));
    V.group.add(intr);
    V.extras.core = mesh(new THREE.TorusGeometry(0.18, 0.04, 12, 40), M.core, { pos: [-4.8, 0.95, 0], rot: [0, Math.PI / 2, 0], shadow: false });
    V.group.add(mesh(new RoundedBoxGeometry(0.9, 0.55, 1.2, 3, 0.05), M.engine, { pos: [-4.6, 0.9, 0] }), V.extras.core);
    // wheels: steer axle, drive axle with duals, tag axle
    const R = 0.52;
    for (const side of [1, -1]) {
        addWheelSlot(V, axles[0], R, side * 1.02, true, side);
        addWheelSlot(V, axles[1], R, side * 0.96, false, side, { dual: 'outer' });
        addWheelSlot(V, axles[1], R, side * 0.63, false, side, { dual: 'inner' });
        addWheelSlot(V, axles[2], R, side * 1.0, false, side);
    }
    V.wheelSpec = s => ({ R, rimR: 0.286, W: 0.3, design: state.sel.wheel, hubR: 0.13, lugs: 10, concave: s.dual === 'outer' ? 0.1 : 0.03, brake: false, spokeDepth: 0.012, seg: 64 });
    V.clickables = []; V.group.traverse(o => { if (o.userData.part) V.clickables.push(o); });
    addUnderglow(V, 10.5, 2.4);
    V.caps = { doors: true, trunk: true, labels: { doors: 'Passenger Doors', trunk: 'Luggage Bays', drive: 'Roll Wheels' } };
    V.interiorCam = { pos: new THREE.Vector3(4.7, 2.6, 0.05), look: new THREE.Vector3(-3, 1.85, 0) };
    V.interiorLabel = 'Cabin';
    V.applyExtra = () => { M.chrome.color.set(state.sel.trim === 'shadow' ? '#1a1a1d' : '#e8eaee'); };
    return V;
}

// ---------------- SUPERBIKE ----------------
function buildBike() {
    const V = newVehicle('bike');
    const M = V.mats;
    M.frame = std({ color: '#a7abb0', metalness: 0.9, roughness: 0.35 });
    M.fork = std({ color: '#c9a03a', metalness: 1, roughness: 0.18 });
    M.spring = std({ color: '#c41022', metalness: 0.5, roughness: 0.35 });
    const lean = new THREE.Group(); V.group.add(lean); V.lean = lean;
    // fairing / tank / tail loft: [x, top, bottom, half-width]
    const keys = [
        [-0.98, 0.95, 0.90, 0.03], [-0.9, 0.98, 0.88, 0.06], [-0.7, 0.95, 0.82, 0.085], [-0.45, 0.88, 0.75, 0.115], [-0.25, 0.86, 0.71, 0.14],
        [-0.12, 0.96, 0.68, 0.17], [0.05, 1.06, 0.62, 0.21], [0.25, 1.08, 0.56, 0.25], [0.42, 1.12, 0.52, 0.265], [0.55, 1.15, 0.57, 0.25],
        [0.7, 1.05, 0.64, 0.2], [0.85, 0.96, 0.7, 0.13], [0.98, 0.86, 0.77, 0.04]];
    const topF = curve(keys.map(k => [k[0], k[1]])), botF = curve(keys.map(k => [k[0], k[2]])), widF = curve(keys.map(k => [k[0], k[3]]));
    const x0 = -0.98, x1 = 0.98, rEnd = 0.07, n = 3.4;
    const bodyPt = (x, th, out) => {
        const dEnd = Math.min(x - x0, x1 - x);
        const e = dEnd < rEnd ? Math.sqrt(Math.max(0, 1 - (1 - dEnd / rEnd) ** 2)) : 1;
        const c = (topF(x) + botF(x)) / 2, h = (topF(x) - botF(x)) / 2;
        out[0] = x; out[1] = c + h * Math.pow(e, 0.6) * spow(Math.sin(th), 2 / n); out[2] = widF(x) * e * Math.pow(Math.max(0, Math.cos(th)), 2 / n);
        return out;
    };
    const xs = sampleList(x0, x1, 120, [0.36, 0.7, -0.62, -0.1], 0, [x0 + 0.002, x0 + 0.01, x0 + 0.03, x1 - 0.002, x1 - 0.01, x1 - 0.03]).reverse();
    const ths = sampleList(-Math.PI / 2, Math.PI / 2, 60, [0.75, 0.45, -1.0]);
    const cols = []; ths.forEach(t => cols.push([t, 1])); for (let j = ths.length - 2; j >= 0; j--) cols.push([ths[j], -1]);
    const nu = xs.length, nv = cols.length;
    const pos = new Float32Array(nu * nv * 3), uv = new Float32Array(nu * nv * 2), tmp = [0, 0, 0];
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
        bodyPt(xs[i], cols[j][0], tmp);
        const k = i * nv + j;
        pos[k * 3] = tmp[0]; pos[k * 3 + 1] = tmp[1]; pos[k * 3 + 2] = tmp[2] * cols[j][1];
        uv[k * 2] = tmp[0]; uv[k * 2 + 1] = j / (nv - 1) * 1.6;
    }
    const full = gridGeometry(pos, uv, nu, nv);
    const P = splitGrid(full, nu, nv, (i, j) => {
        const x = (xs[i] + xs[i + 1]) / 2, th = (cols[j][0] + cols[j + 1][0]) / 2;
        if (x > 0.36 && x < 0.7 && th > 0.75) return 'glass';
        if (x > -0.62 && x < -0.1 && th > 0.45) return 'seat';
        if (th < -1.0 && x > -0.1 && x < 0.5) return 'black';
        if (th < -0.35 && x > 0.08 && x < 0.62 && Math.abs(th + 0.6) < 0.06) return 'black';
        return 'paint';
    });
    const body = mesh(P.paint, M.paint); lean.add(body); V.body = body;
    lean.add(mesh(P.paint, M.inner, { shadow: false }));
    lean.add(mesh(P.glass, M.glass, { shadow: false }));
    lean.add(mesh(P.seat, M.leather));
    lean.add(mesh(P.black, M.plastic));

    // front end: upside-down forks, yoke, clip-on bars, fender, mirrors
    const axF = new THREE.Vector3(0.72, 0.3, 0), head = new THREE.Vector3(0.5, 1.0, 0);
    const dir = head.clone().sub(axF), len = dir.length(); dir.normalize();
    const forkRot = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    for (const z of [-0.105, 0.105]) {
        const outer = mesh(new THREE.CylinderGeometry(0.032, 0.032, len * 0.52, 24), M.plastic);
        outer.position.copy(axF).addScaledVector(dir, len * 0.74); outer.position.z = z; outer.quaternion.copy(forkRot); lean.add(outer);
        const inner = mesh(new THREE.CylinderGeometry(0.024, 0.024, len * 0.5, 24), M.fork);
        inner.position.copy(axF).addScaledVector(dir, len * 0.3); inner.position.z = z; inner.quaternion.copy(forkRot); lean.add(inner);
        lean.add(mesh(new RoundedBoxGeometry(0.09, 0.12, 0.05, 2, 0.015), M.plastic, { pos: [axF.x + 0.01, axF.y + 0.03, z] }));
    }
    lean.add(mesh(new RoundedBoxGeometry(0.16, 0.035, 0.3, 2, 0.012), M.frame, { pos: [head.x - 0.02, head.y + 0.02, 0], rot: [0, 0, -0.32] }));
    lean.add(mesh(new THREE.TorusGeometry(0.33, 0.07, 8, 28, 1.55), M.paint, { pos: [axF.x, axF.y, 0], rot: [0, 0, 0.55], scale: [1, 1, 0.55] }));
    for (const side of [1, -1]) {
        const bar = new THREE.Group();
        bar.add(mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.22, 12).rotateX(Math.PI / 2), M.plastic, { pos: [0, 0, side * 0.11] }));
        bar.add(mesh(new THREE.CylinderGeometry(0.021, 0.021, 0.12, 16).rotateX(Math.PI / 2), M.rubber, { pos: [0, 0, side * 0.2] }));
        bar.add(mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.03, 16).rotateX(Math.PI / 2), M.chrome, { pos: [0, 0, side * 0.275] }));
        bar.add(mesh(new THREE.BoxGeometry(0.012, 0.012, 0.17), M.frame, { pos: [0.05, 0, side * 0.19], rot: [0, side * 0.2, 0] }));
        bar.add(mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.04, 16), M.plastic, { pos: [0, 0.035, side * 0.12] }));
        bar.position.set(head.x - 0.08, head.y + 0.02, 0); bar.rotation.set(side * 0.18, 0, -0.15);
        lean.add(bar);
        lean.add(mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.1, 8), M.plastic, { pos: [0.62, 1.1, side * 0.29], rot: [side * 0.6, 0, 0] }));
        lean.add(mesh(new THREE.SphereGeometry(1, 20, 12), M.paint, { pos: [0.6, 1.14, side * 0.34], scale: [0.04, 0.035, 0.075] }));
    }
    const tft = mesh(new THREE.PlaneGeometry(0.16, 0.09), M.screen, { pos: [0.46, 1.08, 0], rot: [0, -Math.PI / 2, 0], shadow: false });
    tft.rotateX(-0.6); lean.add(tft);

    // twin-spar frame, swingarm, shock, engine, exhaust
    const spar = new THREE.Shape([new THREE.Vector2(0.52, 1.0), new THREE.Vector2(0.42, 1.03), new THREE.Vector2(0.0, 0.83), new THREE.Vector2(-0.17, 0.62), new THREE.Vector2(-0.17, 0.38),
        new THREE.Vector2(-0.06, 0.38), new THREE.Vector2(-0.05, 0.6), new THREE.Vector2(0.06, 0.73), new THREE.Vector2(0.46, 0.88)]);
    const sparG = new THREE.ExtrudeGeometry(spar, { depth: 0.045, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 2 });
    for (const z of [0.125, -0.17]) lean.add(mesh(sparG, M.frame, { pos: [0, 0, z] }));
    const arm = new THREE.Shape([new THREE.Vector2(-0.12, 0.52), new THREE.Vector2(-0.72, 0.36), new THREE.Vector2(-0.74, 0.29), new THREE.Vector2(-0.72, 0.27), new THREE.Vector2(-0.12, 0.4)]);
    const armG = new THREE.ExtrudeGeometry(arm, { depth: 0.04, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 2 });
    for (const z of [0.11, -0.15]) lean.add(mesh(armG, M.frame, { pos: [0, 0, z] }));
    const helix = []; for (let i = 0; i <= 120; i++) { const t = i / 120, a = t * Math.PI * 2 * 8; helix.push(new THREE.Vector3(Math.cos(a) * 0.035, t * 0.24, Math.sin(a) * 0.035)); }
    lean.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(helix), 240, 0.006, 6), M.spring, { pos: [-0.3, 0.44, 0], rot: [0, 0, -0.5] }));
    lean.add(mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.32, 12), M.chrome, { pos: [-0.24, 0.57, 0], rot: [0, 0, -0.5] }));
    const eng = new THREE.Group();
    eng.add(mesh(new RoundedBoxGeometry(0.5, 0.28, 0.32, 3, 0.05), M.engine, { pos: [0.12, 0.27, 0] }));
    for (let i = 0; i < 6; i++) eng.add(mesh(new THREE.BoxGeometry(0.2, 0.008, 0.36), M.engine, { pos: [0.3 + i * 0.012, 0.38 + i * 0.035, 0], rot: [0, 0, -0.4] }));
    eng.add(mesh(new RoundedBoxGeometry(0.3, 0.36, 0.32, 3, 0.04), M.engine, { pos: [0.28, 0.48, 0], rot: [0, 0, -0.4] }));
    eng.add(mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.04, 32).rotateX(Math.PI / 2), M.engineCover, { pos: [0.1, 0.27, 0.19] }));
    eng.add(mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.04, 32).rotateX(Math.PI / 2), M.engineCover, { pos: [-0.02, 0.3, -0.19] }));
    const core = mesh(new THREE.TorusGeometry(0.045, 0.01, 10, 32), M.core, { pos: [0.1, 0.27, 0.215], shadow: false });
    eng.add(core); V.extras.core = core;
    lean.add(eng);
    // sculpted lower fairing panels with a rolled edge
    const lower = new THREE.Shape([new THREE.Vector2(0.68, 0.64), new THREE.Vector2(0.6, 0.36), new THREE.Vector2(0.44, 0.2), new THREE.Vector2(0.2, 0.16),
        new THREE.Vector2(0.27, 0.3), new THREE.Vector2(0.37, 0.46), new THREE.Vector2(0.39, 0.62)]);
    const lowerG = new THREE.ExtrudeGeometry(lower, { depth: 0.02, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 3, curveSegments: 1 });
    for (const side of [1, -1]) {
        const lp = mesh(lowerG, M.paint, { pos: [0, 0, side > 0 ? 0.2 : -0.22] });
        lp.rotation.y = side * 0.08; lean.add(lp);
    }
    lean.add(mesh(new THREE.SphereGeometry(1, 32, 16, 0, Math.PI * 2, Math.PI * 0.45, Math.PI * 0.55), M.paint, { pos: [0.2, 0.3, 0], scale: [0.38, 0.2, 0.17] }));
    lean.add(mesh(new THREE.BoxGeometry(0.5, 0.012, 0.3), M.plastic, { pos: [0.2, 0.3, 0], shadow: false }));
    V.extras.exhaust = new THREE.Group();
    for (const z of [-0.05, 0.05]) {
        const c = new THREE.CatmullRomCurve3([new THREE.Vector3(0.42, 0.5, z), new THREE.Vector3(0.5, 0.3, z), new THREE.Vector3(0.38, 0.1, z * 1.2), new THREE.Vector3(0.0, 0.1, 0.05), new THREE.Vector3(-0.22, 0.24, 0.15)]);
        V.extras.exhaust.add(mesh(new THREE.TubeGeometry(c, 40, 0.022, 10), M.exhaust));
    }
    V.extras.exhaust.add(mesh(new THREE.CylinderGeometry(0.065, 0.07, 0.42, 6), M.exhaust, { pos: [-0.42, 0.36, 0.19], rot: [0, 0, Math.PI / 2 + 0.35] }));
    V.extras.exhaust.add(mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.04, 6), M.carbon, { pos: [-0.62, 0.43, 0.19], rot: [0, 0, Math.PI / 2 + 0.35] }));
    V.extras.exhaust.add(mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.05, 16, 1, true), M.gap, { pos: [-0.645, 0.44, 0.19], rot: [0, 0, Math.PI / 2 + 0.35] }));
    lean.add(V.extras.exhaust);
    // sprocket & chain (left), number-plate hanger, side stand
    lean.add(mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.012, 36).rotateX(Math.PI / 2), M.chrome, { pos: [-0.72, 0.32, -0.1] }));
    for (const y of [0.42, 0.22]) lean.add(mesh(new THREE.BoxGeometry(0.72, 0.012, 0.012), M.plastic, { pos: [-0.36, y, -0.1] }));
    lean.add(mesh(new THREE.BoxGeometry(0.04, 0.18, 0.04), M.plastic, { pos: [-0.9, 0.78, 0], rot: [0, 0, 0.4] }));
    lean.add(mesh(new THREE.BoxGeometry(0.008, 0.12, 0.17), std({ color: '#d9dadc', roughness: 0.4 }), { pos: [-0.96, 0.66, 0], rot: [0, 0, 0.15] }));
    lean.add(mesh(new THREE.PlaneGeometry(0.16, 0.05), std({ map: textTex('VLX 1000', { color: '#111114' }), transparent: true, roughness: 0.4 }), { pos: [-0.9655, 0.66, 0], rot: [0, -Math.PI / 2, 0.15], shadow: false }));
    const stand = mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.34, 8), M.plastic, { pos: [-0.06, 0.16, -0.24], rot: [0.75, 0, 0.25] });
    lean.add(stand);

    // lights & badges
    lean.updateMatrixWorld(true);
    const bodyT = [{ mesh: body, parent: lean }];
    for (const side of [1, -1]) {
        const h0 = hit([body], new THREE.Vector3(2, 0.84, side * 0.055), new THREE.Vector3(-1, 0, 0));
        if (!h0) continue;
        const mat = decalMat(headlightTex('hyper', false, side < 0, false), { emissiveMap: headlightTex('hyper', true, side < 0, false), emissive: '#e8f2ff' });
        addDecal(bodyT, h0.point, new THREE.Vector3(1, 0.1, side * 0.6).normalize(), new THREE.Vector3(0.2, 0.08, 0.3), mat, { minDot: 0.05 });
        V.lightsHead.push(mat);
    }
    {
        const h0 = hit([body], new THREE.Vector3(2, 0.75, 0), new THREE.Vector3(-1, 0, 0));
        if (h0) addDecal(bodyT, h0.point, new THREE.Vector3(1, -0.1, 0), new THREE.Vector3(0.1, 0.07, 0.3), decalMat(intakeTex('hyper'), { rough: 0.5, cc: 0 }), { minDot: 0.2 });
        addSpot(V, new THREE.Vector3(1.0, 0.85, 0), new THREE.Vector3(8, 0, 0), lean);
        const ht = hit([body], new THREE.Vector3(-2, 0.925, 0), new THREE.Vector3(1, 0, 0));
        if (ht) {
            const mat = decalMat(taillightTex('hyper', false, false), { emissiveMap: taillightTex('hyper', true, false), emissive: '#ff1a1a' });
            addDecal(bodyT, ht.point, new THREE.Vector3(-1, 0.3, 0), new THREE.Vector3(0.14, 0.06, 0.3), mat);
            V.lightsTail.push(mat);
        }
    }
    for (const side of [1, -1]) {
        const h0 = hit([body], new THREE.Vector3(0.3, 0.72, side * 2), new THREE.Vector3(0, 0, -side));
        if (h0) addDecal(bodyT, h0.point, h0.normal, new THREE.Vector3(0.34, 0.07, 0.3), decalMat(textTex('VELONIX', { color: '#e9e9ef' }), { metal: 0.6, rough: 0.2 }));
    }
    V.bikeLivery = mat => {
        const out = [];
        for (const side of [1, -1]) out.push(...addDecal(bodyT, new THREE.Vector3(0.1, 0.86, side * 0.3), new THREE.Vector3(0, 0, side), new THREE.Vector3(1.6, 0.42, 0.8), mat, { minDot: 0.25 }));
        out.push(...addDecal(bodyT, new THREE.Vector3(0.1, 1.2, 0), new THREE.Vector3(0, 1, 0), new THREE.Vector3(2.0, 0.36, 0.8), mat, { up: new THREE.Vector3(0, 0, 1), minDot: 0.5 }));
        return out;
    };

    // wheels (17" forged, twin front discs, radial calipers)
    addWheelSlot(V, 0.72, 0.3, 0, true, 1, { parent: lean, steerSign: 0 });
    addWheelSlot(V, -0.72, 0.32, 0, false, 1, { parent: lean });
    V.wheelSpec = s => s.front
        ? { R: 0.3, rimR: 0.216, W: 0.12, design: state.sel.wheel, hubR: 0.042, lugs: 0, concave: 0.006, round: true, discZ: [0.072, -0.078], discR: 0.16, discInner: 0.66, discThick: 0.006, caliperAngle: 2.25, caliperW: 0.032, caliperDepth: 0.05, caliperSpan: 0.6, hat: false, spokeDepth: 0.02 }
        : { R: 0.32, rimR: 0.216, W: 0.19, design: state.sel.wheel, hubR: 0.05, lugs: 0, concave: 0.01, round: true, discZ: [0.112], discR: 0.11, discInner: 0.6, discThick: 0.006, caliperAngle: 4.4, caliperW: 0.03, caliperDepth: 0.045, caliperSpan: 0.7, hat: false, spokeDepth: 0.022 };
    addUnderglow(V, 1.8, 0.7);
    V.caps = { labels: { drive: 'Ride' } };
    V.interiorCam = { pos: new THREE.Vector3(-0.3, 1.45, 0), look: new THREE.Vector3(3, 0.9, 0) };
    V.interiorLabel = 'Rider';
    V.clickables = [];
    V.onFrame = (dt, t, drive) => {
        lean.rotation.x = -0.095 * (1 - drive);
        stand.visible = drive < 0.5;
    };
    V.applyExtra = () => {
        const f = choice('frame'), fk = choice('fork');
        M.frame.color.set(f.hex); M.frame.roughness = f.id === 'alu' ? 0.35 : 0.3; M.frame.metalness = f.id === 'black' ? 0.4 : 0.9;
        M.fork.color.set(fk.hex);
        const ex = state.sel.exhaust;
        M.exhaust.color.set(ex === 'sport' ? '#8d8fa8' : ex === 'black' ? '#141416' : '#d9dbe0');
        V.extras.exhaust.visible = state.sel.engine !== 'electric';
        rebuildLivery(V, null);
    };
    return V;
}

// ==========================================
// 11. VEHICLE MANAGEMENT
// ==========================================
function loadVehicle(model) {
    if (vehicle) { scene.remove(vehicle.group); disposeTree(vehicle.group); }
    let V;
    if (model.type === 'car') V = buildCar(CAR_PRESETS[model.id]);
    else if (model.type === 'bike') V = buildBike();
    else if (model.type === 'truck') V = buildTruck();
    else V = buildBus();
    vehicle = V;
    scene.add(V.group);
    rebuildWheels(V);
    applyAll();
    // studio fit
    const box = new THREE.Box3().setFromObject(V.group);
    const sz = box.getSize(new THREE.Vector3());
    studio.contact.scale.set(sz.x * 1.25, sz.z * 1.5, 1);
    const span = Math.max(sz.x, sz.z);
    studio.key.shadow.camera.left = -span; studio.key.shadow.camera.right = span;
    studio.key.shadow.camera.top = span; studio.key.shadow.camera.bottom = -span;
    studio.key.shadow.camera.far = 40; studio.key.shadow.camera.updateProjectionMatrix();
    const plateR = Math.max(5, span * 0.62 + 1.2);
    studio.plate.scale.set(plateR / 5, 1, plateR / 5);
    V.fit = { center: new THREE.Vector3(0, sz.y * 0.42, 0), radius: sz.length() / 2 };
    controls.maxDistance = V.fit.radius * 6;
    scene.fog.near = V.fit.radius * 3.2; scene.fog.far = V.fit.radius * 9;
    setView(state.view === 'interior' && V.interiorCam ? 'interior' : 'front34', true);
    fxFit(box, plateR);
    startScan(true, fx.booted ? 0.1 : 0.75);
}

function applyAll() {
    const V = vehicle; if (!V) return;
    applyPaint(V.mats.paint, currentPaint());
    const acc = choice('accent'); if (acc && V.mats.accent) V.mats.accent.color.set(acc.hex);
    const tint = choice('tint');
    for (const m of [V.mats.glass, ...Object.values(V.parts).map(p => p.glass && p.glass.material).filter(Boolean)]) {
        m.color.set(tint.col); m.opacity = tint.op;
    }
    applyInsideView(V, state.view === 'interior');
    const up = choice('upholstery');
    V.mats.leather.color.set(up.hex); V.mats.doorCard.color.set(up.hex).multiplyScalar(0.8);
    V.mats.leatherDark.color.set(up.id === 'ivory' ? '#2b2620' : '#0c0c0d');
    const amb = choice('ambient');
    if (amb) V.mats.ambient.color.set(amb.id === 'off' ? '#000000' : amb.hex).multiplyScalar(amb.id === 'off' ? 1 : 2);
    const ug = choice('underglow');
    if (V.extras.underglow) { V.extras.underglow.visible = ug.id !== 'none'; V.mats.underglow.color.set(ug.hex).multiplyScalar(1.4); }
    const eng = state.sel.engine;
    V.mats.engineCover.color.set(eng === 'electric' ? '#cfd3da' : eng === 'antimatter' ? '#140a1e' : '#141416');
    V.mats.core.color.set(eng === 'electric' ? '#2a8cff' : eng === 'antimatter' ? '#bc13fe' : '#ff3b1f').multiplyScalar(2.5);
    applyWheelMats(V);
    if (V.applyExtra) V.applyExtra();
    applyLights();
}

function applyLights() {
    const V = vehicle; if (!V) return;
    const L = state.lights;
    const hi = L === 'on' ? 14 : L === 'drl' ? 6 : 0;
    V.lightsHead.forEach(m => m.emissiveIntensity = hi);
    V.lightsTail.forEach(m => m.emissiveIntensity = L === 'off' ? 0 : L === 'on' ? 9 : 5);
    V.spots.forEach(s => s.intensity = L === 'on' ? 60 : 0);
    (V.lightsAmber || []).forEach(m => m.emissiveIntensity = L === 'off' ? 0 : 4);
}

// ==========================================
// 12. CAMERA VIEWS & INTERACTION
// ==========================================
let camTween = null;
const VIEWS = [
    { id: 'front34', name: '3/4', dir: [1, 0.3, 0.88] },
    { id: 'front', name: 'Front', dir: [1, 0.14, 0.0001] },
    { id: 'side', name: 'Side', dir: [0.0001, 0.13, 1] },
    { id: 'rear34', name: 'Rear', dir: [-1, 0.3, -0.85] },
    { id: 'top', name: 'Top', dir: [0.25, 2.6, 0.0001] },
    { id: 'interior', name: 'Interior' }
];

// From the driver's seat: glass you can see through (tint still shows, reflections don't wash it out) and a cabin light
function applyInsideView(V, inside) {
    if (V.cabinLight) V.cabinLight.intensity = inside ? 1.5 : 0;
    const tint = choice('tint');
    if (!tint || !V.mats.glass) return;
    for (const m of [V.mats.glass, ...Object.values(V.parts).map(p => p.glass && p.glass.material).filter(Boolean)]) {
        m.opacity = inside ? Math.min(0.32, tint.op * 0.4) : tint.op;
        m.envMapIntensity = inside ? 0.1 : 0.9;
        if ('specularIntensity' in m) m.specularIntensity = inside ? 0.15 : 1;
    }
}

function setView(id, instant) {
    const V = vehicle; if (!V) return;
    state.view = id;
    applyInsideView(V, id === 'interior' && !!V.interiorCam);
    let pos, target;
    const fov = id === 'interior' && V.interiorCam ? 68 : 32;
    if (id === 'interior' && V.interiorCam) {
        pos = V.interiorCam.pos.clone();
        target = pos.clone().add(V.interiorCam.look.clone().sub(pos).normalize().multiplyScalar(0.15));
        controls.minDistance = 0.05; controls.maxDistance = 0.4; controls.maxPolarAngle = Math.PI;
        controls.rotateSpeed = -0.35;
    } else {
        const v = VIEWS.find(x => x.id === id) || VIEWS[0];
        const aspect = camera.aspect;
        const dist = V.fit.radius / Math.sin(THREE.MathUtils.degToRad(fov / 2)) * (aspect < 1 ? 1.25 : 0.82);
        target = V.fit.center.clone();
        pos = new THREE.Vector3(...v.dir).normalize().multiplyScalar(dist).add(target);
        controls.minDistance = V.fit.radius * 0.9; controls.maxDistance = V.fit.radius * 6; controls.maxPolarAngle = Math.PI / 2 - 0.04;
        controls.rotateSpeed = 1;
    }
    if (instant) { camera.position.copy(pos); controls.target.copy(target); camera.fov = fov; camera.updateProjectionMatrix(); camTween = null; }
    else camTween = { p0: camera.position.clone(), t0: controls.target.clone(), p1: pos, t1: target, f0: camera.fov, f1: fov, t: 0 };
    renderViews();
}

function initPointer() {
    const el = renderer.domElement;
    let down = null;
    el.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY }; });
    el.addEventListener('pointerup', e => {
        if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 5) return;
        const part = pickPart(e);
        if (part) togglePart(part);
    });
    el.addEventListener('pointermove', e => {
        if (e.buttons) return;
        el.style.cursor = pickPart(e) ? 'pointer' : 'grab';
    });
}
function pickPart(e) {
    if (!vehicle || !vehicle.clickables.length) return null;
    const r = renderer.domElement.getBoundingClientRect();
    const ndc = new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    raycaster.setFromCamera(ndc, camera); raycaster.far = 100;
    const h = raycaster.intersectObjects(vehicle.clickables, true)[0];
    if (!h) return null;
    let o = h.object; while (o && !o.userData.part) o = o.parent;
    return o ? o.userData.part : null;
}
function togglePart(name) {
    const V = vehicle;
    const p = V.parts[name]; if (!p) return;
    p.target = p.target > 0.5 ? 0 : 1;
    renderToolbar();
}
function toggleGroup(group) {
    const V = vehicle;
    const ps = Object.values(V.parts).filter(p => p.group === group);
    if (!ps.length) return;
    const open = ps.some(p => p.target > 0.5);
    ps.forEach(p => p.target = open ? 0 : 1);
    renderToolbar();
}
function groupOpen(group) { return vehicle && Object.values(vehicle.parts).some(p => p.group === group && p.target > 0.5); }

// ==========================================
// 13. ANIMATION LOOP
// ==========================================
let windowsDown = 0, windowsTarget = 0, driveSpeed = 0;
let homeMotion = null, roadSpeed = 0, driveLoad = 0;
function animate() {
    requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
    labEngine.tick(dt);
    const V = vehicle;
    if (V) {
        const k = 1 - Math.exp(-dt * 4.5);
        for (const name in V.parts) {
            const p = V.parts[name];
            p.cur += (p.target - p.cur) * k;
            const e = p.cur;
            if (p.kind === 'rot') { p.pivot.rotation.set(0, 0, 0); p.pivot.rotation[p.axis] = p.angle * e; }
            else if (p.kind === 'slide') { p.pivot.position.copy(p.base).addScaledVector(p.slide, e); }
            else if (p.kind === 'fn') p.fn(e);
        }
        windowsDown += (windowsTarget - windowsDown) * k;
        for (const name in V.parts) {
            const g = V.parts[name].glass;
            if (g) g.position.y = g.userData.baseY - windowsDown * (V.windowDrop || 0.4) * 0.5;
        }
        const motion = SHOWROOM ? homeMotion : labEngine.motion();
        const road = motion ? motion.speed : state.drive ? 8 * (state.driveRate || 1) : 0;
        roadSpeed += (road - roadSpeed) * (1 - Math.exp(-dt * 8));
        driveLoad += ((motion ? motion.load : 0) - driveLoad) * (1 - Math.exp(-dt * 5));
        driveSpeed = Math.min(1, roadSpeed / 3);
        for (const s of V.wheelSlots) {
            const speed = motion && motion.burnout && !s.front ? motion.wheelSpeed : roadSpeed;
            if (s.spinGroup) s.spinGroup.rotation.z = (s.spinGroup.rotation.z - speed / (s.radius || 0.35) * dt) % (Math.PI * 2);
            if (s.front) s.steer.rotation.y = Math.sin(t * 0.7) * (motion ? 0.018 : 0.28) * driveSpeed * (s.steerSign ?? 1);
        }
        if (V.onFrame) V.onFrame(dt, t, driveSpeed);
        const vb = labEngine.vibe(dt, t);
        const intensity = Math.min(1.5, motion ? motion.intensity : 0);
        const bounce = reduceMotion ? 0 : Math.sin(t * (14 + Math.min(60, roadSpeed))) * Math.min(0.012, roadSpeed * 0.00013);
        V.group.position.y = (vb ? vb.y : 0) + bounce;
        const inside = state.view === 'interior';           // from the driver's seat the car must not slide under the camera
        V.group.position.x = reduceMotion || inside ? 0 : -driveLoad * V.fit.radius * 0.025;
        V.group.rotation.x = (vb ? vb.roll : 0) + (reduceMotion ? 0 : Math.sin(t * 2.5) * 0.006 * intensity);
        V.group.rotation.z = reduceMotion || inside ? 0 : driveLoad * 0.012 * Math.min(1, intensity);
        if (inside && V.cluster) {                            // live instruments, about 30 times a second
            V.cluster.t = (V.cluster.t || 0) + dt;
            if (V.cluster.t > 0.033) {
                V.cluster.t = 0;
                const on = labEngine.running(), m = labEngine.motion();
                V.cluster.draw(m ? m.intensity : 0, m ? m.speed * 3.6 : 0, !on ? 'P' : m && m.speed > 0.5 ? 'D' : 'N', on);
            }
        }
        if (V.wheel) {                                        // the steering wheel follows the front wheels (about 12:1)
            const fw = V.wheelSlots.find(s => s.front);
            if (!V.wheel.userData.q0) V.wheel.userData.q0 = V.wheel.quaternion.clone();
            V.wheel.quaternion.copy(V.wheel.userData.q0).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), (fw ? fw.steer.rotation.y : 0) * -12));
        }
        if (V.extras.core) V.extras.core.scale.setScalar(state.sel.engine === 'antimatter' ? 1 + Math.sin(t * 4) * 0.12 : 1);
    }
    if (camTween) {
        camTween.t = Math.min(1, camTween.t + dt / 1.1);
        const e = 1 - Math.pow(1 - camTween.t, 3);
        camera.position.lerpVectors(camTween.p0, camTween.p1, e);
        controls.target.lerpVectors(camTween.t0, camTween.t1, e);
        if (camTween.f0 !== camTween.f1) { camera.fov = lerp(camTween.f0, camTween.f1, e); camera.updateProjectionMatrix(); }
        if (camTween.t >= 1) camTween = null;
    }
    if (SHOWROOM) driveShowroom(dt);
    else {
        controls.autoRotate = state.rotate && state.view !== 'interior';
        controls.update();
        updateReadout(dt);
    }
    updateFX(dt, t);
    composer.render();
}

// ==========================================
// 13b. STUDIO FX (neon turntable, floor grid, dust, scan sweep)
// ==========================================
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const FX_ENV = [
    { color: '#bc13fe', ring: 1.0, grid: 0.13, dust: 0.5 },   // Studio
    { color: '#8a12c4', ring: 0.35, grid: 0.07, dust: 0.0 },  // Daylight
    { color: '#d04bff', ring: 1.5, grid: 0.28, dust: 0.75 }   // Neon Night
];
const fx = { scanT: -1, delay: 0, booted: false };
// Clips only the vehicle (its materials get it in fxFit); parked far above the scene when idle
const scanClip = new THREE.Plane(new THREE.Vector3(0, -1, 0), 1e4);

function initFX() {
    const g = new THREE.Group(); scene.add(g); fx.group = g;
    const glowMat = () => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false, fog: false });
    const flat = (geo, mat, y) => { const m = new THREE.Mesh(geo, mat); m.rotation.x = -Math.PI / 2; m.position.y = y; return m; };

    fx.ringMat = glowMat();
    fx.ring = flat(new THREE.RingGeometry(0.988, 1, 220), fx.ringMat, 0.006); g.add(fx.ring);
    fx.innerMat = glowMat();
    fx.inner = flat(new THREE.RingGeometry(0.86, 0.864, 180), fx.innerMat, 0.006); g.add(fx.inner);
    fx.dashMat = glowMat();
    fx.dash = new THREE.Group(); fx.dash.position.y = 0.007; g.add(fx.dash);
    for (let i = 0; i < 8; i++) fx.dash.add(flat(new THREE.RingGeometry(0.925, 0.94, 24, 1, i * Math.PI / 4, Math.PI / 9), fx.dashMat, 0));

    fx.grid = new THREE.GridHelper(80, 80, 0xffffff, 0xffffff);
    fx.grid.material.transparent = true; fx.grid.material.depthWrite = false;
    fx.grid.position.y = -0.056; g.add(fx.grid);

    // Long road markers and wind streaks make acceleration readable from every camera angle.
    fx.road = new THREE.Group(); g.add(fx.road);
    fx.roadMat = glowMat(); fx.roadMat.color.set('#b55cff'); fx.roadMat.opacity = 0;
    const streakGeo = new THREE.BoxGeometry(1, 0.014, 0.035);
    for (let i = 0; i < 48; i++) {
        const m = new THREE.Mesh(streakGeo, fx.roadMat);
        const side = i % 2 ? 1 : -1;
        m.position.set((i / 48) * 80 - 40, i < 24 ? 0.01 : 0.4 + (i % 5) * 0.55, side * (2.5 + (i % 7) * 0.5));
        m.userData.length = 0.8 + (i % 5) * 0.45;
        fx.road.add(m);
    }

    const N = 420, pos = new Float32Array(N * 3);
    fx.dustSpeed = new Float32Array(N);
    for (let i = 0; i < N; i++) {
        const r = 1.2 + Math.random() * 8.5, a = Math.random() * Math.PI * 2;
        pos[i * 3] = Math.cos(a) * r; pos[i * 3 + 1] = Math.random() * 5; pos[i * 3 + 2] = Math.sin(a) * r;
        fx.dustSpeed[i] = 0.05 + Math.random() * 0.18;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    fx.dustPos = dustGeo.attributes.position;
    fx.dustMat = new THREE.PointsMaterial({
        size: 0.045, sizeAttenuation: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
        map: canvasTex(64, 64, (ctx, w, h) => {
            const gr = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
            gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
            ctx.fillStyle = gr; ctx.fillRect(0, 0, w, h);
        })
    });
    fx.dust = new THREE.Points(dustGeo, fx.dustMat); g.add(fx.dust);

    fx.scanMat = new THREE.MeshBasicMaterial({
        transparent: true, depthWrite: false, toneMapped: false, fog: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
        map: canvasTex(256, 256, (ctx, w, h) => {
            ctx.fillStyle = 'rgba(255,255,255,.022)'; ctx.fillRect(0, 0, w, h);
            ctx.strokeStyle = 'rgba(255,255,255,.055)'; ctx.lineWidth = 1;
            for (let i = 16; i < w; i += 16) { ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, h); ctx.moveTo(0, i); ctx.lineTo(w, i); ctx.stroke(); }
            ctx.shadowColor = '#fff'; ctx.shadowBlur = 10; ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.strokeRect(4, 4, w - 8, h - 8);
        })
    });
    fx.scan = flat(new THREE.PlaneGeometry(1, 1), fx.scanMat, 0); fx.scan.visible = false; g.add(fx.scan);
}

function fxEnv() {
    if (!fx.group) return;
    const f = FX_ENV[state.env], c = new THREE.Color(f.color);
    fx.ringMat.color.copy(c).multiplyScalar(4.2 * f.ring);
    fx.innerMat.color.copy(c).multiplyScalar(1.4 * f.ring);
    fx.dashMat.color.copy(c).multiplyScalar(2.6 * f.ring);
    fx.grid.material.color.copy(c); fx.grid.material.opacity = f.grid;
    fx.roadMat.color.copy(c).multiplyScalar(state.env === 1 ? 0.8 : 2.5);
    fx.dustMat.color.set(state.env === 2 ? '#e7b8ff' : '#cfc6e8'); fx.dustMat.opacity = f.dust; fx.dust.visible = f.dust > 0;
    fx.scanMat.color.copy(c).multiplyScalar(state.env === 1 ? 1.6 : 4.5);
}

function fxFit(box, plateR) {
    if (!fx.group) return;
    const r = plateR + 0.04;
    fx.ring.scale.set(r, r, 1); fx.inner.scale.set(r, r, 1); fx.dash.scale.set(r, 1, r);
    fx.box = box.clone();
    // Every vehicle material gets the scan clip plane (compiled once, while the new model is being built anyway)
    vehicle.group.traverse(o => {
        if (o.material) for (const m of [].concat(o.material)) { m.clippingPlanes = [scanClip]; m.clipShadows = true; }
    });
}

// Sweep a glowing scan plane through the vehicle; materialize also reveals it from the floor up
function startScan(materialize, delay = 0) {
    if (!fx.box || reduceMotion) return;
    fx.inside = state.view === 'interior';
    if (fx.inside && !materialize) return;
    const sz = fx.box.getSize(new THREE.Vector3()), c = fx.box.getCenter(new THREE.Vector3());
    fx.scan.scale.set(sz.x * 1.08 + 0.12, sz.z * 1.08 + 0.12, 1);
    fx.scan.position.set(c.x, fx.box.min.y, c.z);
    fx.materialize = materialize; fx.delay = delay; fx.scanDur = materialize ? 1.5 : 0.95; fx.scanT = 0;
    if (materialize) scanClip.constant = fx.box.min.y - 0.01;
}

function updateFX(dt, t) {
    if (!fx.group) return;
    const travel = reduceMotion ? 0 : roadSpeed;
    fx.grid.position.x = travel > 0.02 ? (fx.grid.position.x - travel * dt) % 1 : 0;
    fx.road.visible = travel > 0.2;
    fx.roadMat.opacity = Math.min(0.6, travel / 90);
    for (const line of fx.road.children) {
        line.position.x = ((line.position.x - travel * dt + 40) % 80 + 80) % 80 - 40;
        line.scale.x = line.userData.length + Math.min(10, travel * 0.035);
    }
    if (!reduceMotion) fx.dash.rotation.y += dt * 0.22;
    fx.ringMat.opacity = reduceMotion ? 1 : 0.78 + Math.sin(t * 2.2) * 0.22;
    if (fx.dust.visible && !reduceMotion) {
        const p = fx.dustPos.array;
        for (let i = 0; i < fx.dustSpeed.length; i++) {
            p[i * 3 + 1] += fx.dustSpeed[i] * dt; if (p[i * 3 + 1] > 5) p[i * 3 + 1] = 0;
            p[i * 3] = ((p[i * 3] - travel * dt + 12) % 24 + 24) % 24 - 12;
        }
        fx.dustPos.needsUpdate = true;
        fx.dust.rotation.y += dt * 0.025;
    }
    if (fx.scanT < 0) return;
    if (fx.delay > 0) { fx.delay -= dt; return; }
    fx.scanT = Math.min(1, fx.scanT + dt / fx.scanDur);
    const k = fx.scanT, e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
    const y = lerp(fx.box.min.y - 0.02, fx.box.max.y + 0.08, e);
    fx.scan.visible = state.view !== 'interior'; fx.scan.position.y = y;
    fx.scanMat.opacity = k > 0.82 ? (1 - k) / 0.18 : Math.min(1, k * 8);
    if (fx.materialize) scanClip.constant = y;
    if (k >= 1) { fx.scanT = -1; fx.scan.visible = false; scanClip.constant = 1e4; }
}

// Stage readout: camera range and heading, scene
let readoutTime = 0;
function updateReadout(dt) {
    readoutTime += dt;
    if (readoutTime < 0.25) return;
    readoutTime = 0;
    const off = camera.position.clone().sub(controls.target);
    const heading = (THREE.MathUtils.radToDeg(Math.atan2(off.x, off.z)) + 360) % 360;
    $('readout').innerHTML = `<span class="live">Live</span><span>Range <b>${off.length().toFixed(1)} m</b></span><span>CAM <b>${heading.toFixed(0).padStart(3, '0')}°</b></span><span>Scene <b>${ENVS[state.env].name}</b></span>`;
}

// ---------- UI motion helpers ----------
const GLYPHS = '<>/\\[]{}=+*#_-01ABCDEFXV';
function decode(el, text) {
    cancelAnimationFrame(el._decode);
    if (reduceMotion) { el.innerText = text; return; }
    const start = performance.now(), dur = 450 + text.length * 22;
    const step = now => {
        const p = Math.min(1, (now - start) / dur);
        let out = '';
        for (let i = 0; i < text.length; i++) out += text[i] === ' ' || i / text.length < p * 1.2 - 0.15 ? text[i] : GLYPHS[(Math.random() * GLYPHS.length) | 0];
        el.innerText = p < 1 ? out : text;
        if (p < 1) el._decode = requestAnimationFrame(step);
    };
    el._decode = requestAnimationFrame(step);
}
// Rolls a number from what is shown now to the new value; no-op when unchanged
function rollTo(el, value, format) {
    if (el._value === value) return false;
    cancelAnimationFrame(el._roll);
    const from = el._value, start = performance.now();
    el._value = value;
    if (reduceMotion || from === undefined) { el.innerText = format(value); return false; }
    const step = now => {
        const p = Math.min(1, (now - start) / 700), e = 1 - Math.pow(1 - p, 3);
        el.innerText = format(from + (value - from) * e);
        if (p < 1) el._roll = requestAnimationFrame(step);
    };
    el._roll = requestAnimationFrame(step);
    return true;
}
function ping(el) { if (!el) return; el.classList.remove('ping'); void el.offsetWidth; el.classList.add('ping'); }
function flashTitle() {
    const st = document.querySelector('.stage-title');
    st.classList.remove('flash'); void st.offsetWidth; st.classList.add('flash');
}

// ==========================================
// 14. UI
// ==========================================
const $ = id => document.getElementById(id);
const fmt = n => '$' + Math.round(n).toLocaleString();

function groupsFor(tab) {
    const type = state.model.type;
    return OPTIONS.filter(g => g.tab === tab && g.types.includes(type));
}
function choicesFor(g) { const type = state.model.type; return g.choices.filter(c => !c.types || c.types.includes(type)); }

function ensureDefaults() {
    for (const g of OPTIONS) {
        if (!g.types.includes(state.model.type)) continue;
        if (!choicesFor(g).find(c => c.id === state.sel[g.id])) state.sel[g.id] = defaultId(g);
    }
}

function priceLabel(p) { return p === 0 ? 'Included' : (p > 0 ? '+' : '') + fmt(p); }

function visibleTabs() { return TABS.filter(t => t.id === 'model' || t.id === 'summary' || groupsFor(t.id).length); }
// Standard spec: the model's own launch spec first (special editions), then the option's default
function defaultId(g, m = state.model) {
    const cs = g.choices.filter(c => !c.types || c.types.includes(m.type)), want = m.spec && m.spec[g.id];
    return (cs.find(c => c.id === want) || cs.find(c => c.id === g.def) || cs[0]).id;
}
function tabChanged(id) { return groupsFor(id).some(g => state.sel[g.id] !== defaultId(g)); }

function renderTabs() {
    const tabs = visibleTabs();
    if (!tabs.find(t => t.id === state.tab)) state.tab = 'model';
    $('tabs').innerHTML = tabs.map((t, i) => `<button class="tab ${t.id === state.tab ? 'on' : ''}" data-tab="${t.id}"><span class="no">${String(i + 1).padStart(2, '0')}</span><i class="fas ${t.icon}"></i>${t.name}${tabChanged(t.id) ? '<span class="dot" title="Customised"></span>' : ''}</button>`).join('');
    $('tabs').querySelectorAll('.tab').forEach(b => b.onclick = () => goTab(b.dataset.tab));
}
function goTab(id) {
    if (state.tab === id) return;
    state.tab = id; renderTabs(); renderPanel();
    const body = $('panelBody'); body.scrollTop = 0;
    body.classList.remove('swap'); void body.offsetWidth; body.classList.add('swap');
    clearTimeout(body._swap); body._swap = setTimeout(() => body.classList.remove('swap'), 900);
}
function stepTab(dir) { const tabs = visibleTabs(), t = tabs[tabs.findIndex(x => x.id === state.tab) + dir]; if (t) goTab(t.id); }
function stepNav() {
    const tabs = visibleTabs(), i = tabs.findIndex(t => t.id === state.tab), prev = tabs[i - 1], next = tabs[i + 1];
    return `<div class="steps">${prev ? `<button class="step-btn" type="button" data-step="${prev.id}"><i class="fas fa-arrow-left"></i><span><small>Back</small>${prev.name}</span></button>` : ''}` +
        `${next ? `<button class="step-btn next" type="button" data-step="${next.id}"><span><small>Next</small>${next.name}</span><i class="fas fa-arrow-right"></i></button>` : ''}</div>`;
}

function renderPanel() {
    const body = $('panelBody');
    const type = state.model.type;
    if (hover) previewOff();
    if (state.tab === 'model') {
        body.innerHTML = `<div class="group"><div class="group-title"><h3>Select Model</h3><span>${carModels.length} available</span></div>
          <div class="cards wide">${carModels.map(m => `<div class="card ${m.id === state.model.id ? 'on' : ''}" data-model="${m.id}">
            <i class="fas ${m.icon}"></i><div class="txt"><span class="nm">${m.name}${m.special ? '<span class="sp-tag">Special</span>' : ''}</span><span class="ds">${m.eyebrow} · ${m.tagline}</span></div>
            <span class="pr">${fmt(m.price)}</span></div>`).join('')}</div></div>
          <div class="group"><div class="group-title"><h3>Signature Looks</h3><span>One click, whole car</span></div>
          <div class="looks">${LOOKS.map(l => `<button class="look" type="button" data-look="${l.id}"><span class="art" style="background:${l.art}"></span><span class="nm">${l.name}</span><span class="ds">${l.desc}</span></button>`).join('')}</div>
          <button class="wide-btn" type="button" data-act="surprise"><i class="fas fa-dice"></i> Surprise me</button></div>` + stepNav();
        body.querySelectorAll('[data-model]').forEach(el => el.onclick = () => {
            if (el.dataset.model === state.model.id) return;
            remember(); setModel(carModels.find(m => m.id === el.dataset.model));
        });
        bindCommon(body);
        return;
    }
    if (state.tab === 'summary') {
        body.innerHTML = summaryPanel() + stepNav();
        bindCommon(body); bindGarage(body);
        return;
    }
    let html = '';
    for (const g of groupsFor(state.tab)) {
        const cs = choicesFor(g), cur = cs.find(c => c.id === state.sel[g.id]) || cs[0];
        const curName = g.id === 'engine' ? cur.names[type] : cur.name;
        html += `<div class="group"><div class="group-title"><h3>${g.title}</h3><span>${priceLabel(cur.price)}</span></div>`;
        if (g.style === 'paint') {
            html += `<div class="group-sub" data-sub="${g.id}">${cur.custom ? 'Individual · ' + FINISHES[state.custom.finish].label : curName}<em>${cur.custom ? state.custom.hex.toUpperCase() : FINISHES[cur.finish].label}</em></div>`;
            for (const fin of ['solid', 'metallic', 'matte', 'chrome', 'iridescent']) {
                const list = cs.filter(c => c.finish === fin && !c.custom);
                if (!list.length) continue;
                html += `<div class="finish-label">${FINISHES[fin].label}</div><div class="swatches">` +
                    list.map(c => `<div class="swatch ${c.id === cur.id ? 'on' : ''}" title="${c.name} · ${priceLabel(c.price)}" data-g="${g.id}" data-c="${c.id}" style="background:${swatchBg(c.hex, c.finish)}"></div>`).join('') + '</div>';
            }
            const cc = cs.find(c => c.custom);
            html += `<div class="finish-label">Individual</div><div class="custom-color">
                <div class="swatch ${cur.custom ? 'on' : ''}" title="Individual colour" data-g="${g.id}" data-c="${cc.id}" style="background:${swatchBg(state.custom.hex, state.custom.finish)}"><span class="mk"><i class="fas fa-plus"></i></span></div>
                <div class="cc-main"><label for="customHexText">Any colour you can imagine<small>${priceLabel(cc.price)}</small></label>
                  <div class="cc-row"><input type="color" id="customHex" value="${state.custom.hex}" aria-label="Pick a colour"><input class="hex" id="customHexText" value="${state.custom.hex.toUpperCase()}" maxlength="7" spellcheck="false" autocomplete="off"></div></div>
                <div class="finish-seg">${['solid', 'metallic', 'matte'].map(f => `<button type="button" class="${state.custom.finish === f ? 'on' : ''}" data-finish="${f}">${FINISHES[f].label}</button>`).join('')}</div></div>`;
        } else if (g.style === 'swatch') {
            html += `<div class="group-sub" data-sub="${g.id}">${curName}</div><div class="swatches">` +
                cs.map(c => `<div class="swatch ${c.id === cur.id ? 'on' : ''}" title="${c.name} · ${priceLabel(c.price)}" data-g="${g.id}" data-c="${c.id}" style="background:${c.hex.startsWith('linear') ? c.hex : swatchBg(c.hex, 'metallic')}"></div>`).join('') + '</div>';
        } else if (g.style === 'chips') {
            html += `<div class="chips">` + cs.map(c => `<div class="chip ${c.id === cur.id ? 'on' : ''}" data-g="${g.id}" data-c="${c.id}">${c.name}<small>${c.price ? '+' + fmt(c.price) : ''}</small></div>`).join('') + '</div>';
        } else if (g.style === 'wheel') {
            html += `<div class="group-sub">${curName}</div><div class="cards">` + cs.map(c => `<div class="card ${c.id === cur.id ? 'on' : ''}" data-g="${g.id}" data-c="${c.id}">${wheelSVG(c.id)}<span class="nm">${c.name}</span><span class="pr">${priceLabel(c.price)}</span></div>`).join('') + '</div>';
        } else if (g.style === 'engine') {
            html += `<div class="cards wide">` + cs.map(c => `<div class="card ${c.id === cur.id ? 'on' : ''}" data-g="${g.id}" data-c="${c.id}"><i class="fas ${c.icon}"></i>
                <div class="txt"><span class="nm">${c.names[type]}</span><span class="ds">${c.desc} · ${Math.round(state.model.hp * c.hpMul)} hp</span></div><span class="pr">${priceLabel(c.price)}</span></div>`).join('') + '</div>';
        } else {
            html += `<div class="cards">` + cs.map(c => `<div class="card ${c.id === cur.id ? 'on' : ''}" data-g="${g.id}" data-c="${c.id}"><i class="fas ${c.icon || 'fa-circle'}"></i><span class="nm">${c.name}</span>${c.desc ? `<span class="ds">${c.desc}</span>` : ''}<span class="pr">${priceLabel(c.price)}</span></div>`).join('') + '</div>';
        }
        html += '</div>';
    }
    if (state.tab === 'lights') {
        html += `<div class="group"><div class="group-title"><h3>Light Preview</h3><span>Not priced</span></div><div class="chips">` +
            [['off', 'Off'], ['drl', 'Daytime'], ['on', 'Full Beam']].map(([id, n]) => `<div class="chip ${state.lights === id ? 'on' : ''}" data-light="${id}">${n}</div>`).join('') + '</div></div>';
    }
    if (state.tab === 'power') html += labEngine.html();
    body.innerHTML = html + stepNav();
    body.querySelectorAll('[data-g]').forEach(el => el.onclick = () => select(el.dataset.g, el.dataset.c));
    // hovering a colour tries it on the car; leaving puts the chosen one back
    if (canHover) body.querySelectorAll('.swatch[data-g]').forEach(el => {
        if (el.dataset.c === 'custom') return;
        el.onpointerenter = () => previewOn(el.dataset.g, el.dataset.c);
        el.onpointerleave = previewOff;
    });
    body.querySelectorAll('[data-light]').forEach(el => el.onclick = () => { state.lights = el.dataset.light; applyLights(); renderPanel(); renderToolbar(); });
    bindCustom(body);
    bindCommon(body);
    if (state.tab === 'power') labEngine.bind();
}
function bindCommon(body) {
    body.querySelectorAll('[data-step]').forEach(el => el.onclick = () => goTab(el.dataset.step));
    body.querySelectorAll('[data-look]').forEach(el => el.onclick = () => applyLook(LOOKS.find(l => l.id === el.dataset.look)));
    body.querySelectorAll('[data-act]').forEach(el => el.onclick = () => ACTIONS[el.dataset.act]());
}
function bindCustom(body) {
    const ch = $('customHex'), ct = $('customHexText');
    if (!ch) return;
    let editing = false;
    const live = hex => {
        if (!editing) { remember(); editing = true; }
        state.custom.hex = hex; state.sel.paint = 'custom';
        applyAll(); updateStats();
        const sw = body.querySelector('[data-c="custom"]'); if (sw) sw.style.background = swatchBg(hex, state.custom.finish);
    };
    const done = () => { if (editing) { editing = false; renderTabs(); renderPanel(); } };
    ch.oninput = () => { ct.value = ch.value.toUpperCase(); ct.classList.remove('bad'); live(ch.value); };
    ch.onchange = done;
    ct.oninput = () => {
        let v = ct.value.trim(); if (v[0] !== '#') v = '#' + v;
        const ok = /^#[0-9a-f]{6}$/i.test(v);
        ct.classList.toggle('bad', !ok && v.length >= 7);
        if (ok) { ch.value = v.toLowerCase(); live(v.toLowerCase()); }
    };
    ct.onchange = done;
    body.querySelectorAll('[data-finish]').forEach(b => b.onclick = () => {
        if (state.custom.finish === b.dataset.finish && state.sel.paint === 'custom') return;
        remember(); state.custom.finish = b.dataset.finish; select('paint', 'custom', false);
    });
}

// ---------- hover preview ----------
let hover = null;
const canHover = matchMedia('(hover: hover) and (pointer: fine)').matches;
function previewOn(g, c) {
    if (hover && hover.g !== g) previewOff();
    const sub = $('panelBody').querySelector(`[data-sub="${g}"]`);
    if (!hover) hover = { g, prev: state.sel[g], html: sub ? sub.innerHTML : '' };
    state.sel[g] = c; applyAll();
    const ch = OPTIONS.find(o => o.id === g).choices.find(x => x.id === c);
    if (sub) { sub.classList.add('preview'); sub.innerHTML = `${ch.name}<em>${priceLabel(ch.price)}</em>`; }
}
function previewOff() {
    if (!hover) return;
    const { g, prev, html } = hover;
    hover = null;
    state.sel[g] = prev; applyAll();
    const sub = $('panelBody').querySelector(`[data-sub="${g}"]`);
    if (sub) { sub.classList.remove('preview'); sub.innerHTML = html; }
}

function swatchBg(hex, finish) {
    if (finish === 'matte') return hex;
    if (finish === 'chrome') return `radial-gradient(circle at 35% 30%, #fff 0%, ${hex} 35%, #3a2a08 100%)`;
    if (finish === 'iridescent') return `conic-gradient(from 30deg, #7cf, #c7f, #f9c, #fd8, #8fd, #7cf)`;
    return `radial-gradient(circle at 35% 30%, rgba(255,255,255,.55) 0%, ${hex} 38%, rgba(0,0,0,.65) 100%), ${hex}`;
}

function select(groupId, choiceId, record = true) {
    if (hover) { state.sel[hover.g] = hover.prev; hover = null; }
    if (record && state.sel[groupId] !== choiceId) remember();
    const prevWheel = wheelKey();
    state.sel[groupId] = choiceId;
    if (wheelKey() !== prevWheel) rebuildWheels(vehicle);
    applyAll();
    renderTabs(); renderPanel(); updateStats();
    labEngine.sync();
    ping($('panelBody').querySelector(`[data-g="${groupId}"][data-c="${choiceId}"]`));
    if (fx.scanT < 0) startScan(false);
    const g = OPTIONS.find(o => o.id === groupId), c = g.choices.find(x => x.id === choiceId);
    toast(`${g.title}: ${groupId === 'engine' ? c.names[state.model.type] : c.name}`);
}
function wheelKey() { return state.sel.wheel + '|' + state.sel.wsize; }

// keepSel: restoring a saved build, whose selection is already complete
function setModel(m, keepSel) {
    labEngine.stop(true);
    const prev = state.model;
    state.model = m;
    // options still on the old model's standard spec move to the new model's (a special edition arrives in its
    // launch spec); anything the visitor picked themselves stays
    if (!keepSel) for (const g of OPTIONS) {
        if (g.types.includes(m.type) && (!g.types.includes(prev.type) || state.sel[g.id] === undefined || state.sel[g.id] === defaultId(g, prev))) state.sel[g.id] = defaultId(g);
    }
    ensureDefaults();
    windowsTarget = 0;
    loadVehicle(m);
    renderTabs(); renderPanel(); renderToolbar(); updateStats();
    labEngine.sync();
    ping($('panelBody').querySelector(`[data-model="${m.id}"]`));
}

function renderToolbar() {
    const V = vehicle; if (!V) return;
    const c = V.caps || {};
    const tools = [];
    if (c.doors) tools.push({ id: 'doors', icon: 'fa-door-open', tip: (c.labels?.doors || 'Open Doors') + ' (D)', on: groupOpen('doors') });
    if (c.hood) tools.push({ id: 'hood', icon: 'fa-car-on', tip: c.labels?.hood || 'Hood', on: groupOpen('hood') });
    if (c.trunk) tools.push({ id: 'trunk', icon: 'fa-box-open', tip: c.labels?.trunk || 'Trunk', on: groupOpen('trunk') });
    if (c.windows) tools.push({ id: 'windows', icon: 'fa-window-maximize', tip: 'Lower Windows', on: windowsTarget > 0.5 });
    tools.push({ id: 'lights', icon: 'fa-lightbulb', tip: 'Lights: ' + { off: 'Off', drl: 'Daytime', on: 'Full Beam' }[state.lights] + ' (L)', on: state.lights !== 'off' });
    if (labEngine.available) tools.push({ id: 'engine', icon: 'fa-key', tip: (labEngine.running() ? 'Engine Off' : 'Start Engine') + ' (E)', on: labEngine.running() });
    tools.push({ id: 'drive', icon: 'fa-circle-play', tip: c.labels?.drive || 'Spin Wheels', on: state.drive });
    tools.push({ id: 'rotate', icon: 'fa-rotate', tip: 'Auto Rotate (R)', on: state.rotate });
    tools.push({ id: 'env', icon: 'fa-sun', tip: 'Scene: ' + ENVS[state.env].name, on: false });
    $('toolbar').innerHTML = tools.map(t => `<div class="tool ${t.on ? 'on' : ''}" data-tool="${t.id}"><i class="fas ${t.icon}"></i><span class="tip">${t.tip}</span></div>`).join('');
    $('toolbar').querySelectorAll('.tool').forEach(el => el.onclick = () => toolAction(el.dataset.tool));
    $('hint').style.display = c.doors || c.hood ? '' : 'none';
}
function toolAction(id) {
    if (id === 'doors' || id === 'hood' || id === 'trunk') toggleGroup(id);
    else if (id === 'windows') windowsTarget = windowsTarget > 0.5 ? 0 : 1;
    else if (id === 'lights') { state.lights = { off: 'drl', drl: 'on', on: 'off' }[state.lights]; applyLights(); if (state.tab === 'lights') renderPanel(); }
    else if (id === 'drive') state.drive = !state.drive;
    else if (id === 'engine') { labEngine.toggle(); return; }
    else if (id === 'rotate') state.rotate = !state.rotate;
    else if (id === 'env') { state.env = (state.env + 1) % ENVS.length; applyEnv(); toast('Scene: ' + ENVS[state.env].name); }
    renderToolbar();
}

function renderViews() {
    const V = vehicle;
    const vs = VIEWS.filter(v => v.id !== 'interior' || (V && V.interiorCam));
    $('views').innerHTML = vs.map(v => `<button class="${state.view === v.id ? 'on' : ''}" data-view="${v.id}">${v.id === 'interior' && V.interiorLabel ? V.interiorLabel : v.name}</button>`).join('');
    $('views').querySelectorAll('button').forEach(b => b.onclick = () => setView(b.dataset.view));
}

function statMods() {
    const m = { spd: 0, acc: 0, hnd: 0 };
    for (const g of OPTIONS) {
        if (!g.types.includes(state.model.type)) continue;
        const c = choicesFor(g).find(x => x.id === state.sel[g.id]);
        if (c && c.stats) for (const k in c.stats) m[k] += c.stats[k];
    }
    return m;
}
function totalPrice() {
    let t = state.model.price;
    for (const g of OPTIONS) {
        if (!g.types.includes(state.model.type)) continue;
        const c = choicesFor(g).find(x => x.id === state.sel[g.id]);
        if (c) t += c.price;
    }
    return t;
}

function updateStats() {
    const m = state.model, eng = choice('engine'), boost = eng.boost, mods = statMods();
    const total = totalPrice();
    if (rollTo($('totalPrice'), total, fmt)) { const tp = $('totalPrice'); tp.classList.remove('bump'); void tp.offsetWidth; tp.classList.add('bump'); }
    $('monthly').innerHTML = `from <b>${fmt(total / 60 * 1.049)}</b>/mo<br><small>60 months · 4.9% APR</small>`;
    $('priceSplit').innerText = `Base ${fmt(m.price)} · Options ${total > m.price ? '+' + fmt(total - m.price) : 'none'}`;
    if (lastPrice && lastPrice.model === m.id && lastPrice.total !== total) showDelta(total - lastPrice.total);
    lastPrice = { model: m.id, total };
    syncURL();
    if (fx.titleId !== m.id) {
        fx.titleId = m.id;
        decode($('modelNameDisplay'), m.name); decode($('stageEyebrow'), m.eyebrow); flashTitle();
    }
    $('panelModel').innerText = m.name;
    $('stageTagline').innerText = m.tagline;
    const spd = Math.min(100, m.speed + boost + mods.spd), acc = Math.min(100, m.acc + boost / 2 + mods.acc), hnd = Math.min(100, m.handling + mods.hnd);
    updateBar('barSpeed', 'statSpeedVal', spd);
    updateBar('barAcc', 'statAccVal', acc);
    updateBar('barHand', 'statHandVal', hnd);
    rollTo($('specHp'), Math.round(m.hp * eng.hpMul), Math.round);
    $('specZero').innerText = m.zero ? (m.zero * (1 - (boost + mods.acc) / 100 * 0.9)).toFixed(1) + 's' : '—';
    rollTo($('specTop'), Math.round(m.vmax * (1 + (boost + mods.spd) / 200)), Math.round);
    if (state.tab === 'summary') renderPanel();
}
let lastPrice = null;
function showDelta(d) {
    const el = $('priceDelta');
    el.textContent = (d > 0 ? '+' : '−') + fmt(Math.abs(d));
    el.className = 'delta' + (d < 0 ? ' down' : '');
    void el.offsetWidth; el.classList.add('show');
}
function updateBar(barId, txtId, val) {
    $(barId).style.width = val + '%';
    $(txtId).innerText = Math.round(val);
}

function summaryRows() {
    const type = state.model.type, rows = [[state.model.name, fmt(state.model.price)]];
    for (const g of OPTIONS) {
        if (!g.types.includes(type)) continue;
        const c = choicesFor(g).find(x => x.id === state.sel[g.id]); if (!c) continue;
        let name = g.id === 'engine' ? c.names[type] : c.name;
        if (c.custom) name += ` (${state.custom.hex.toUpperCase()}, ${FINISHES[state.custom.finish].label})`;
        rows.push([g.title, `${name} · ${priceLabel(c.price)}`]);
    }
    return rows;
}
function summaryHTML() {
    return `<ul class="summary-list">${summaryRows().map(([a, b]) => `<li><span>${a}</span><span>${b}</span></li>`).join('')}<li class="total"><span>Total</span><span>${fmt(totalPrice())}</span></li></ul>`;
}

function finishBuild() {
    $('modalSub').innerText = `${state.model.name} — ${state.model.eyebrow}`;
    $('modalList').innerHTML = summaryRows().map(([a, b]) => `<li><span>${a}</span><span>${b}</span></li>`).join('') + `<li class="total"><span>Total</span><span>${fmt(totalPrice())}</span></li>`;
    $('modal').classList.add('show');
}
window.finishBuild = finishBuild;
// handle for console debugging
window.velonix = { state, setView, setModel, select, toolAction, togglePart, get vehicle() { return vehicle; } };

// ---------- Showroom camera: the Home page sets goals, this eases toward them ----------
// az/el in radians around the vehicle, dist as a multiple of the framing distance,
// ty lifts the look-at point (x fit radius), x/y slide the vehicle across the screen (fraction of width/height)
// span: the share of the screen's width the vehicle gets beside the page's text (wide screens only)
const show = { az: 0.85, el: 0.2, dist: 1, ty: 0, x: 0, y: 0, span: 1, drift: 0.1, scrub: 0, ox: 0, oy: 0, cur: null };
// short-lived camera effects layered on top of the goal (Home's Engine Room): zoom, dip and shake
const kick = { dist: 1, el: 0, shake: 0, speed: 0 };  // speed slides the floor grid past the vehicle
const TAU = Math.PI * 2;
const nearAz = (a, ref) => a + TAU * Math.round((ref - a) / TAU);
function driveShowroom(dt) {
    const V = vehicle, inside = state.view === 'interior';
    const k = 1 - Math.exp(-dt * 2.4);
    show.ox = lerp(show.ox, show.x, k); show.oy = lerp(show.oy, show.y, k);
    const w = renderer.domElement.clientWidth, h = renderer.domElement.clientHeight;
    if (w && h) camera.setViewOffset(w, h, -show.ox * w, -show.oy * h, w, h);
    if (V && !camTween && !inside) {
        if (!reduceMotion) show.az += show.drift * dt;
        if (!show.cur) {
            const off = camera.position.clone().sub(controls.target), r = off.length();
            show.cur = { az: Math.atan2(off.x, off.z), el: Math.asin(off.y / r), r };
            show.az = nearAz(show.az, show.cur.az - show.scrub);
        }
        const target = V.fit.center.clone(); target.y += show.ty * V.fit.radius;
        const wide = camera.aspect >= 1, room = wide ? Math.max(1, 1 / (camera.aspect * show.span)) : 1;
        const r = V.fit.radius / Math.sin(THREE.MathUtils.degToRad(camera.fov / 2)) * (wide ? 0.82 * room : 1.25) * show.dist;
        const c = show.cur;
        c.az = lerp(c.az, show.az + show.scrub, k); c.el = lerp(c.el, show.el + kick.el, k); c.r = lerp(c.r, r * kick.dist, k);
        controls.target.lerp(target, k);
        const ja = (Math.random() - 0.5) * kick.shake, je = Math.max(0.01, c.el + (Math.random() - 0.5) * kick.shake);
        camera.position.set(Math.sin(c.az + ja) * Math.cos(je), Math.sin(je), Math.cos(c.az + ja) * Math.cos(je)).multiplyScalar(c.r).add(controls.target);
    } else show.cur = null;
    camera.updateProjectionMatrix();
    camera.lookAt(controls.target);
}

function perf() {
    const m = state.model, eng = choice('engine'), boost = eng.boost, mods = statMods();
    return {
        hp: Math.round(m.hp * eng.hpMul),
        zero: m.zero ? +(m.zero * (1 - (boost + mods.acc) / 100 * 0.9)).toFixed(1) : 0,
        top: Math.round(m.vmax * (1 + (boost + mods.spd) / 200)),
        price: totalPrice()
    };
}

if (SHOWROOM) Object.assign(window.velonix, {
    ready: false,
    models: carModels,
    show(o) {
        if (o.view === 'interior') { if (state.view !== 'interior' && vehicle && vehicle.interiorCam) setView('interior'); }
        else if (state.view === 'interior') setView('front34');
        for (const key of ['el', 'dist', 'ty', 'x', 'y', 'span', 'drift']) if (o[key] !== undefined) show[key] = o[key];
        if (o.az !== undefined) show.az = show.cur ? nearAz(o.az, show.cur.az - show.scrub) : o.az;
    },
    nudge(dx, dy = 0) { show.az -= dx * 0.008; show.el = clamp(show.el + dy * 0.004, 0.02, 0.75); },
    kick(o) { for (const key of ['dist', 'el', 'shake', 'speed']) if (o[key] !== undefined) kick[key] = o[key]; },
    motion(o) { homeMotion = o; },
    scrub(v) { show.scrub = v; },
    // option change without toast, panel render or scan pass
    quiet(group, id) {
        const prevWheel = wheelKey();
        state.sel[group] = id;
        if (wheelKey() !== prevWheel) rebuildWheels(vehicle);
        applyAll();
    },
    choices(group) {
        const g = OPTIONS.find(o => o.id === group), type = state.model.type;
        if (!g || !g.types.includes(type)) return [];
        return choicesFor(g).filter(c => !c.custom).map(c => ({ id: c.id, name: group === 'engine' ? c.names[type] : c.name, hex: c.hex, finish: c.finish, price: c.price, desc: c.desc }));
    },
    set(o) {
        if (o.env !== undefined && o.env !== state.env) { state.env = o.env; applyEnv(); }
        if (o.lights && o.lights !== state.lights) { state.lights = o.lights; applyLights(); }
        if (o.drive !== undefined) state.drive = o.drive;
        if (o.driveRate !== undefined) state.driveRate = o.driveRate;
    },
    theme(light) { applyTheme(light ? 'light' : 'dark', true); },
    perf
});

let toastTimer;
function toast(msg) {
    const t = $('toast'); t.innerText = msg; t.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 1600);
}

// ==========================================
// 14b. LAB TOOLS: undo, signature looks, garage, sharing, sound check, keyboard
// ==========================================
const esc = v => String(v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const STANDARD_CUSTOM = { hex: '#00d9c8', finish: 'metallic' };

// ---------- undo / redo ----------
const undoStack = { past: [], future: [] };
const snapshot = () => ({ model: state.model.id, sel: { ...state.sel }, custom: { ...state.custom } });
function remember() {
    undoStack.past.push(snapshot());
    if (undoStack.past.length > 80) undoStack.past.shift();
    undoStack.future.length = 0;
    paintHistory();
}
function paintHistory() {
    $('undoBtn').disabled = !undoStack.past.length;
    $('redoBtn').disabled = !undoStack.future.length;
}
// redraw everything that depends on the selection; prevWheel is wheelKey() from before the change
function refresh(prevWheel) {
    if (wheelKey() !== prevWheel) rebuildWheels(vehicle);
    applyAll(); renderTabs(); renderPanel(); updateStats(); labEngine.sync();
    if (fx.scanT < 0) startScan(false);
}
function restoreBuild(b) {
    const m = carModels.find(x => x.id === b.model) || state.model, prevWheel = wheelKey();
    state.sel = { ...b.sel }; state.custom = { ...STANDARD_CUSTOM, ...b.custom };
    if (m.id !== state.model.id) setModel(m, true);
    else { ensureDefaults(); refresh(prevWheel); }
}
function undo() { if (!undoStack.past.length) return; undoStack.future.push(snapshot()); restoreBuild(undoStack.past.pop()); paintHistory(); toast('Undo'); }
function redo() { if (!undoStack.future.length) return; undoStack.past.push(snapshot()); restoreBuild(undoStack.future.pop()); paintHistory(); toast('Redo'); }
function resetBuild() {
    remember();
    const prevWheel = wheelKey();
    state.sel = {}; state.custom = { ...STANDARD_CUSTOM }; ensureDefaults();
    refresh(prevWheel);
    toast('Back to standard spec');
}

// ---------- signature looks ----------
// Options that don't exist on the current vehicle are skipped; a list means "first one this vehicle has"
const LOOKS = [
    { id: 'stealth', name: 'Stealth', desc: 'Matte graphite, blacked out', art: 'linear-gradient(135deg,#4a4d52,#111214 65%)',
      sel: { paint: 'mgrey', roof: 'black', accent: 'graphite', livery: 'none', wheel: ['star', 'bikeTri', 'truckSteel'], wsize: 's1', wfinish: 'black', caliper: 'black', trim: 'shadow', grille: 'black', aero: 'lip', mirrors: 'black', underglow: 'none', frame: 'black', fork: 'black', stacks: 'black', lightbar: 'off', headlights: 'laser', tint: 't3', upholstery: 'black', inlay: 'carbon', ambient: 'blue', exhaust: 'black' } },
    { id: 'track', name: 'Track Day', desc: 'Yellow, wing, ceramics', art: 'linear-gradient(110deg,#f0bd00 44%,#111 44% 50%,#f0bd00 50% 56%,#111 56% 62%,#f0bd00 62%)',
      sel: { paint: 'yellow', roof: 'carbon', accent: 'orange', livery: 'twinB', wheel: ['mesh', 'bikeCarbon', 'truckAero'], wsize: 's2', wfinish: 'black', caliper: 'red', disc: 'ceramic', trim: 'shadow', grille: 'black', aero: 'wing', mirrors: 'carbon', underglow: 'none', frame: 'red', fork: 'gold', headlights: 'laser', tint: 't2', upholstery: 'red', inlay: 'carbon', ambient: 'white', exhaust: 'sport' } },
    { id: 'neon', name: 'Neon Night', desc: 'Purple glow, dark matter', art: 'radial-gradient(circle at 30% 75%,#bc13fe,#2a0845 60%,#050208)',
      sel: { paint: 'purple', roof: 'black', accent: 'purple', livery: 'none', wheel: ['turbine', 'bikeTri', 'truckPolish'], wfinish: 'gunmetal', caliper: 'purple', trim: 'shadow', grille: 'glow', underglow: 'purple', frame: 'purple', fork: 'black', stacks: 'black', lightbar: 'on', headlights: 'laser', tint: 't2', upholstery: 'purple', ambient: 'purple', engine: 'antimatter', exhaust: 'black' } },
    { id: 'heritage', name: 'Heritage', desc: 'Isle green, walnut, cognac', art: 'linear-gradient(135deg,#1d6b51,#0c2a20 62%,#8a4520)',
      sel: { paint: 'green', roof: 'body', accent: 'white', livery: 'none', wheel: ['multi', 'bikeY', 'truckPolish'], wsize: 's0', wfinish: 'silver', caliper: 'gold', trim: 'chrome', grille: 'chrome', aero: 'none', mirrors: 'body', underglow: 'none', frame: 'alu', fork: 'gold', stacks: 'chrome', headlights: 'led', tint: 't0', upholstery: 'cognac', inlay: 'wood', ambient: 'amber', exhaust: 'std', engine: 'v8' } },
    { id: 'arctic', name: 'Arctic Ion', desc: 'Matte pearl, electric', art: 'linear-gradient(135deg,#f4f5f6,#d3d3cd 55%,#00e5ff)',
      sel: { paint: 'mwhite', roof: 'glass', accent: 'cyan', livery: 'none', wheel: ['aero', 'bikeTri', 'truckAero'], wsize: 's1', wfinish: 'bicolor', caliper: 'blue', trim: 'shadow', grille: 'black', underglow: 'cyan', frame: 'alu', fork: 'silver', stacks: 'none', headlights: 'laser', tint: 't1', upholstery: 'ivory', inlay: 'alu', ambient: 'blue', engine: 'electric' } },
    { id: 'midas', name: 'Midas', desc: 'Pure gold, bronze, ivory', art: 'radial-gradient(circle at 35% 30%,#fff,#d6a62a 35%,#3a2a08)',
      sel: { paint: 'gold', roof: 'black', accent: 'graphite', livery: 'none', wheel: ['double', 'bikeY', 'truckPolish'], wsize: 's2', wfinish: 'bronze', caliper: 'black', trim: 'shadow', grille: 'black', mirrors: 'black', underglow: 'none', frame: 'black', fork: 'gold', stacks: 'chrome', tint: 't2', upholstery: 'ivory', inlay: 'wood', ambient: 'amber', exhaust: 'sport' } }
];
function applyLook(look) {
    remember();
    const prevWheel = wheelKey(), type = state.model.type;
    state.sel = {}; ensureDefaults();
    for (const [gid, want] of Object.entries(look.sel)) {
        const g = OPTIONS.find(o => o.id === gid);
        if (!g || !g.types.includes(type)) continue;
        const cs = choicesFor(g), id = [].concat(want).find(w => cs.some(c => c.id === w && !c.custom));
        if (id) state.sel[gid] = id;
    }
    refresh(prevWheel);
    toast(`${look.name} · ${fmt(totalPrice())}`);
}
function surprise() {
    remember();
    const prevWheel = wheelKey(), type = state.model.type;
    for (const g of OPTIONS) {
        if (!g.types.includes(type)) continue;
        const cs = choicesFor(g).filter(c => !c.custom);
        // keep combustion more often than not, it's the one you can hear
        state.sel[g.id] = g.id === 'engine' && Math.random() < 0.55 ? cs[0].id : cs[(Math.random() * cs.length) | 0].id;
    }
    refresh(prevWheel);
    toast(`Surprise build · ${fmt(totalPrice())}`);
}

// ---------- sharing ----------
function paintName() { const p = choice('paint'); return p.custom ? 'Individual ' + state.custom.hex.toUpperCase() : p.name; }
function defaultName() { return `${state.model.name.split(' ').pop()} · ${paintName()}`; }
// only options that differ from standard go in the link, so links stay short
function shareQuery() {
    const q = new URLSearchParams({ model: state.model.id });
    for (const g of OPTIONS) if (g.types.includes(state.model.type) && state.sel[g.id] && state.sel[g.id] !== defaultId(g)) q.set(g.id, state.sel[g.id]);
    if (state.sel.paint === 'custom') { q.set('hex', state.custom.hex.slice(1)); q.set('finish', state.custom.finish); }
    return '?' + q;
}
const shareURL = () => location.href.split(/[?#]/)[0] + shareQuery();
let urlTimer;
function syncURL() {
    if (SHOWROOM) return;
    clearTimeout(urlTimer);
    urlTimer = setTimeout(() => history.replaceState(null, '', shareQuery()), 250);
}
async function copyLink() {
    const url = shareURL();
    try { await navigator.clipboard.writeText(url); toast('Share link copied'); }
    catch (e) { window.prompt('Copy this link to share your build', url); }
}
// Grab the current frame (must run in the same task as the render, before the canvas is presented)
function capture(w, h) {
    composer.render();
    const src = renderer.domElement, c = document.createElement('canvas');
    c.width = w; c.height = h;
    const k = Math.min(src.width / w, src.height / h), sw = w * k, sh = h * k;
    c.getContext('2d').drawImage(src, (src.width - sw) / 2, (src.height - sh) / 2, sw, sh, 0, 0, w, h);
    return c;
}
function downloadImage() {
    const src = renderer.domElement, c = capture(src.width, src.height), ctx = c.getContext('2d'), w = c.width, h = c.height, s = h / 900, pad = 40 * s;
    const g = ctx.createLinearGradient(0, h * 0.7, 0, h);
    g.addColorStop(0, 'rgba(5,5,6,0)'); g.addColorStop(1, 'rgba(5,5,6,.8)');
    ctx.fillStyle = g; ctx.fillRect(0, h * 0.7, w, h * 0.3);
    ctx.fillStyle = '#bc13fe'; ctx.font = `800 ${20 * s}px Orbitron, sans-serif`; ctx.fillText('VELONIX', pad, h - pad - 54 * s);
    ctx.fillStyle = '#ffffff'; ctx.font = `800 ${40 * s}px Orbitron, sans-serif`; ctx.fillText(state.model.name, pad, h - pad);
    ctx.textAlign = 'right';
    ctx.font = `700 ${34 * s}px Orbitron, sans-serif`; ctx.fillText(fmt(totalPrice()), w - pad, h - pad);
    ctx.fillStyle = '#d2d2dc'; ctx.font = `600 ${21 * s}px Rajdhani, sans-serif`;
    ctx.fillText(`${paintName()} · ${choice('engine').names[state.model.type]}`, w - pad, h - pad - 54 * s);
    c.toBlob(blob => {
        if (!blob) { toast('Could not save the image'); return; }
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob); a.download = `velonix-${state.model.id}.png`;
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 4000);
        toast('Image saved');
    }, 'image/png');
}

// ---------- my garage (localStorage) ----------
const GARAGE_KEY = 'velonix-garage', GARAGE_MAX = 12;
const garage = {
    list() { try { const l = JSON.parse(localStorage.getItem(GARAGE_KEY)); return Array.isArray(l) ? l : []; } catch (e) { return []; } },
    save(l) { try { localStorage.setItem(GARAGE_KEY, JSON.stringify(l)); return true; } catch (e) { return false; } }
};
function saveBuild(name, status, quiet) {
    let thumb = '';
    try { thumb = capture(320, 180).toDataURL('image/jpeg', 0.72); } catch (e) {}
    const b = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name: (name || defaultName()).slice(0, 40), ...snapshot(), price: totalPrice(), date: Date.now(), status: status || '', thumb };
    const list = [b, ...garage.list()].slice(0, GARAGE_MAX);
    if (!garage.save(list)) { b.thumb = ''; if (!garage.save(list)) { toast('Could not save: browser storage is full'); return false; } }
    if (!quiet) toast(`Saved to My Garage: ${b.name}`);
    if (state.tab === 'summary') renderPanel();
    return true;
}
function loadBuild(id) {
    const b = garage.list().find(x => x.id === id); if (!b) return;
    remember(); restoreBuild(b);
    toast(`Loaded ${b.name}`);
}
function buildCard(b) {
    const m = carModels.find(x => x.id === b.model);
    const img = typeof b.thumb === 'string' && b.thumb.startsWith('data:image/') ? `<img src="${b.thumb}" alt="">` : '<span class="noimg"><i class="fas fa-car-side"></i></span>';
    return `<div class="build">${img}
      <div><div class="nm" title="${esc(b.name)}">${esc(b.name)}</div><div class="meta">${esc(m ? m.name : b.model)} · ${fmt(+b.price || 0)}</div>
      <div class="meta">${b.status ? `<span class="tag">${esc(b.status)}</span> · ` : ''}${new Date(+b.date || 0).toLocaleDateString()}</div></div>
      <div class="acts"><button class="icon-btn" type="button" data-load="${esc(b.id)}" title="Load this build"><i class="fas fa-arrow-rotate-left"></i></button>
      <button class="icon-btn danger" type="button" data-del="${esc(b.id)}" title="Delete"><i class="fas fa-trash-can"></i></button></div></div>`;
}
function summaryPanel() {
    const list = garage.list();
    return `<div class="group"><div class="group-title"><h3>Specification</h3><span>${state.model.name}</span></div>${summaryHTML()}</div>
      <div class="group"><div class="group-title"><h3>Share</h3><span>Send it to a friend</span></div>
        <div class="share-row">
          <button class="act-btn" type="button" data-act="link"><i class="fas fa-link"></i>Copy link</button>
          <button class="act-btn" type="button" data-act="image"><i class="fas fa-camera"></i>Save image</button>
          <button class="act-btn" type="button" data-act="surprise"><i class="fas fa-dice"></i>Surprise me</button>
        </div></div>
      <div class="group"><div class="group-title"><h3>My Garage</h3><span>${list.length ? `${list.length} of ${GARAGE_MAX} saved` : 'Saved on this device'}</span></div>
        <div class="save-row"><input id="buildName" maxlength="40" placeholder="${esc(defaultName())}" aria-label="Build name"><button class="act-btn" type="button" data-act="save"><i class="fas fa-floppy-disk"></i>Save</button></div>
        <div class="garage">${list.length ? list.map(buildCard).join('') : '<p class="empty">No saved builds yet. Save this one and it will be waiting here next time.</p>'}</div></div>`;
}
function bindGarage(body) {
    body.querySelectorAll('[data-load]').forEach(el => el.onclick = () => loadBuild(el.dataset.load));
    // delete asks twice: the first click arms the button
    body.querySelectorAll('[data-del]').forEach(el => el.onclick = () => {
        if (!el.classList.contains('armed')) {
            el.classList.add('armed'); el.style.borderColor = '#ff3b5c'; el.style.color = '#ff3b5c'; el.title = 'Click again to delete';
            setTimeout(() => { el.classList.remove('armed'); el.style.borderColor = el.style.color = ''; el.title = 'Delete'; }, 2500);
            return;
        }
        garage.save(garage.list().filter(x => x.id !== el.dataset.del));
        renderPanel(); toast('Build deleted');
    });
    const inp = $('buildName');
    if (inp) inp.onkeydown = e => { if (e.key === 'Enter') ACTIONS.save(); };
}
const ACTIONS = {
    surprise, link: copyLink, image: downloadImage,
    save: () => { const inp = $('buildName'); saveBuild(inp ? inp.value.trim() : ''); }
};

// ---------- sound check: start the engine and rev it (engine-audio.js); the sound follows the power core and exhaust ----------
const labEngine = (() => {
    const A = window.VelonixAudio;
    if (!A || SHOWROOM) return { available: false, html: () => '', bind() {}, sync() {}, tick() {}, toggle() {}, press() {}, release() {}, stop() {}, running: () => false, vibe: () => null, motion: () => null };
    const sim = new A.Sim(A.ENGINES.spectre);
    let ctx = null, master = null, engine = null, spec = null, held = false, prevLights = null, shown = -1, roll = 0;
    let volume = 70;
    try { const v = JSON.parse(localStorage.getItem('velonix-volume')); if (typeof v === 'number') volume = v; } catch (e) {}
    const specFor = () => A.CORES[state.sel.engine] || A.ENGINES[state.model.id] || A.ENGINES.spectre;
    const tone = () => ({ sport: { loud: 1.2, rasp: 0.6 }, black: { loud: 1.05, deep: 1 } })[state.sel.exhaust] || {};
    const chimes = () => spec.crank === 0;   // the electric cores power up with a chime instead of a starter

    function init() {
        if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
        const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
        ctx = new AC();
        master = ctx.createGain(); master.gain.value = 0; setVolume();
        const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 6; comp.attack.value = 0.004; comp.release.value = 0.2;
        const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -2; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = 0.001; lim.release.value = 0.08;
        master.connect(comp); comp.connect(lim); lim.connect(ctx.destination);
        A.create(ctx).then(e => {
            if (!e) { toast('Engine sound needs a newer browser'); return; }
            engine = e; e.output.connect(master);
            e.setProfile(spec.sound, spec, tone()); sim.attach(e);
            if (sim.started && chimes()) e.chime(spec.sound === 'core');
        });
    }
    function setVolume() { if (master) master.gain.setTargetAtTime(Math.pow(volume / 100, 1.6) * 2.2, ctx.currentTime, 0.05); }
    function sync() {
        const next = specFor();
        if (next !== spec) {
            spec = next; sim.configure(next);
            if (engine) { engine.setProfile(next.sound, next, tone()); if (sim.started && chimes()) engine.chime(next.sound === 'core'); }
            const name = $('scName'); if (name) name.innerText = next.label;
        } else if (engine) engine.setTone(tone());
        paint();
    }
    function start() {
        init(); sync();
        sim.start();
        if (engine && chimes()) engine.chime(spec.sound === 'core');
        prevLights = state.lights; state.lights = 'on'; applyLights();
        renderToolbar(); paint();
    }
    function stop(park = false) {
        if (!sim.started) { if (park === true) sim.park(); return; }
        sim.stop(); held = false;
        if (park === true) sim.park();
        if (prevLights) { state.lights = prevLights; prevLights = null; applyLights(); }
        renderToolbar(); paint();
    }
    function press() { init(); if (!sim.started) start(); held = true; sim.throttle(true); paint(); }
    function release() { if (!held) return; held = false; sim.throttle(false); paint(); }
    function toggle() { if (sim.started) stop(); else start(); }
    const stateText = () => !sim.started ? 'Engine off' : sim.crankT > 0 ? 'Cranking' : held ? (sim.rpm > spec.limit ? 'Overdrive' : 'Accelerating') : sim.speed > 1 ? 'Coasting' : spec.idle === 0 ? 'Ready' : 'Idling';
    function paint() {
        const box = $('soundCheck'); if (!box || !spec) return;
        box.classList.toggle('running', sim.started);
        $('scRev').innerHTML = sim.started ? '<i class="fas fa-gauge-high"></i> <span>Hold to accelerate</span>' : '<i class="fas fa-power-off"></i> <span>Start engine</span>';
        $('scRev').classList.toggle('held', held);
        $('scStop').disabled = !sim.started;
        box._st = stateText(); $('scState').innerText = box._st;
    }
    function tick(dt) {
        if (!spec || (!sim.started && sim.rpm <= 0 && sim.speed <= 0)) return;
        sim.roadKph = state.model.vmax * (state.sel.engine === 'v8' ? 1 : 1.25);
        sim.step(dt);
        const box = $('soundCheck'); if (!box) return;
        const r = Math.round(sim.rpm / 10) * 10;
        if (r !== shown) { shown = r; $('scRpm').innerText = r.toLocaleString('en-US'); $('scBar').style.width = (sim.rpm / (sim.rpm + spec.limit) * 100).toFixed(1) + '%'; }
        $('scSpeed').innerText = Math.round(sim.speed * 3.6).toLocaleString('en-US');
        box.style.setProperty('--throb', Math.min(1, sim.rpm / spec.limit).toFixed(2));
        const st = stateText(); if (st !== box._st) { box._st = st; $('scState').innerText = st; }
    }
    // the body shivers at idle and rolls against the torque when you rev it
    function vibe(dt, t) {
        if (!spec || (!sim.started && sim.rpm < 5) || reduceMotion) { roll = 0; return null; }
        const frac = Math.min(1, sim.rpm / spec.limit), amp = (0.0009 + frac * 0.0016) * (spec.idle ? 1 : 0.35);
        roll += ((sim.load ? -0.007 * frac : 0) - roll) * Math.min(1, dt * 5);
        return { y: Math.sin(t * (38 + frac * 60)) * amp + (Math.random() - 0.5) * amp * 0.5, roll: roll + Math.sin(t * 21) * amp * 0.9 };
    }
    function html() {
        const s = specFor();
        return `<div class="group"><div class="group-title"><h3>Sound Check</h3><span id="scName">${s.label}</span></div>
          <div class="sound-check" id="soundCheck">
            <div class="sc-top"><div><b class="sc-rpm" id="scRpm">${(Math.round(sim.rpm / 10) * 10).toLocaleString('en-US')}</b><small>rpm</small></div><span class="sc-state" id="scState">Engine off</span></div>
            <div class="sc-speed"><b id="scSpeed">${Math.round(sim.speed * 3.6).toLocaleString('en-US')}</b><small>km/h</small><span>NO LIMITS</span></div>
            <div class="sc-bar"><i id="scBar" style="width:${(sim.rpm / (sim.rpm + s.limit) * 100).toFixed(1)}%"></i></div>
            <div class="sc-btns">
              <button class="sc-rev" id="scRev" type="button"></button>
              <button class="icon-btn sc-stop" id="scStop" type="button" title="Engine off (E)" aria-label="Engine off"><i class="fas fa-power-off"></i></button>
            </div>
            <label class="sc-vol"><i class="fas fa-volume-high"></i><input type="range" min="0" max="100" value="${volume}" id="scVol" aria-label="Volume"><em id="scVolVal">${volume >= 100 ? 'MAX' : volume}</em></label>
            <p class="sc-hint">Hold to accelerate, or hold <kbd>Space</kbd>. Unlimited revs. Wheels and road follow your speed. Swap the core or exhaust to change the sound.</p>
          </div></div>`;
    }
    function bind() {
        const rev = $('scRev'); if (!rev) return;
        if (!spec) { spec = specFor(); sim.configure(spec); }
        shown = -1;
        rev.onpointerdown = e => { if (e.button) return; e.preventDefault(); rev.setPointerCapture(e.pointerId); press(); };
        ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(t => rev.addEventListener(t, release));
        rev.oncontextmenu = e => e.preventDefault();
        rev.onkeydown = e => { if (e.code === 'Enter' && !e.repeat) { e.preventDefault(); press(); } };
        rev.onkeyup = e => { if (e.code === 'Enter') release(); };
        $('scStop').onclick = stop;
        const vol = $('scVol');
        vol.oninput = () => {
            volume = +vol.value;
            try { localStorage.setItem('velonix-volume', JSON.stringify(volume)); } catch (e) {}
            $('scVolVal').innerText = volume >= 100 ? 'MAX' : volume;
            init(); setVolume();
        };
        paint();
    }
    // browsers keep audio locked until a gesture; a background tab stops the engine
    document.addEventListener('visibilitychange', () => { if (document.hidden) { stop(); sim.park(); if (ctx) ctx.suspend(); } });
    return { available: true, html, bind, sync, tick, toggle, press, release, stop, running: () => sim.started, vibe, motion: () => spec && (sim.started || sim.speed > 0 || sim.rpm > 0) ? sim.motion() : null };
})();

// ---------- keyboard ----------
function toggleKeys(force) {
    const pop = $('keysPop'), on = force ?? !pop.classList.contains('show');
    pop.classList.toggle('show', on);
    $('keysBtn').setAttribute('aria-expanded', String(on));
}
function initKeys() {
    if (SHOWROOM) return;
    addEventListener('keydown', e => {
        if (e.target.closest('input, textarea, select')) return;
        const mod = e.ctrlKey || e.metaKey;
        if (mod && e.code === 'KeyZ') { e.preventDefault(); e.shiftKey ? redo() : undo(); return; }
        if (mod && e.code === 'KeyY') { e.preventDefault(); redo(); return; }
        if (mod || e.altKey) return;
        if (e.code === 'Space') {
            // Other focused controls keep their normal Space action; the throttle can start the engine.
            if (!labEngine.available || (!labEngine.running() && e.target.closest('button, a') && !e.target.closest('#scRev'))) return;
            e.preventDefault(); if (!e.repeat) labEngine.press();
            return;
        }
        if (e.repeat) return;
        if (e.code === 'Escape') { toggleKeys(false); $('modal').classList.remove('show'); return; }
        if (e.key === '?') { toggleKeys(); return; }
        const n = parseInt(e.key, 10);
        if (n >= 1 && n <= 6) { const vs = VIEWS.filter(v => v.id !== 'interior' || (vehicle && vehicle.interiorCam)); if (vs[n - 1]) setView(vs[n - 1].id); return; }
        const caps = (vehicle && vehicle.caps) || {};
        const act = { KeyR: 'rotate', KeyL: 'lights', KeyE: 'engine', KeyD: caps.doors ? 'doors' : null }[e.code];
        if (act) { toolAction(act); return; }
        if (e.code === 'ArrowRight') stepTab(1);
        else if (e.code === 'ArrowLeft') stepTab(-1);
    });
    addEventListener('keyup', e => { if (e.code === 'Space') labEngine.release(); });
    addEventListener('pointerdown', e => { if (!e.target.closest('#keysPop, #keysBtn')) toggleKeys(false); });
}

// ==========================================
// 15. BOOT
// ==========================================
// Loader progress: bar, status line and a counted percentage; yields a frame so each stage paints
let bootShown = 0;
function step(pct, label) {
    $('bootBar').style.transform = `scaleX(${pct / 100})`;
    $('bootStep').innerText = label;
    const from = bootShown, start = performance.now(); bootShown = pct;
    const tick = now => {
        const p = Math.min(1, (now - start) / 350);
        $('bootPct').innerText = Math.round(from + (pct - from) * p) + '%';
        if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    return new Promise(r => requestAnimationFrame(() => setTimeout(r, 60)));
}

async function boot() {
    applyTheme(document.documentElement.dataset.theme, false);
    $('themeToggle').onclick = () => applyTheme(document.documentElement.dataset.theme === 'light' ? 'dark' : 'light', true);
    try {
        await step(8, 'Syncing typefaces');
        await Promise.race([Promise.all([document.fonts.load('800 40px Orbitron'), document.fonts.load('600 20px Rajdhani')]), new Promise(r => setTimeout(r, 2500))]);
        await step(26, 'Baking material maps');
        buildTextures();
        await step(52, 'Powering studio rig');
        initThreeJS();
        const params = new URLSearchParams(window.location.search);
        const requested = carModels.find(c => c.id === params.get('model'));
        if (requested) state.model = requested;
        ensureDefaults();
        for (const [k, v] of params) {
            const g = OPTIONS.find(o => o.id === k);
            if (g && g.types.includes(state.model.type) && choicesFor(g).some(c => c.id === v && !c.custom)) state.sel[k] = v;
        }
        // shared links carry an individual colour as ?paint=custom&hex=rrggbb&finish=matte
        const hex = params.get('hex'), fin = params.get('finish');
        if (params.get('paint') === 'custom' && /^[0-9a-f]{6}$/i.test(hex || '')) {
            state.custom.hex = '#' + hex.toLowerCase();
            if (['solid', 'metallic', 'matte'].includes(fin)) state.custom.finish = fin;
            state.sel.paint = 'custom';
        }
        await step(74, 'Assembling ' + state.model.name);
        loadVehicle(state.model);
        renderTabs(); renderPanel(); renderToolbar(); updateStats();
        animate();
        await step(100, 'Studio online');
        fx.booted = true;
        if (SHOWROOM) { window.velonix.ready = true; parent.postMessage({ velonix: 'ready' }, location.origin); }
        setTimeout(() => $('loader').classList.add('hide'), 380);
    } catch (err) {
        console.error(err);
        velonixFail(err.message);
    }
    $('panelBody').addEventListener('pointermove', e => {
        const card = e.target.closest('.card'); if (!card) return;
        const r = card.getBoundingClientRect();
        card.style.setProperty('--mx', (e.clientX - r.left) + 'px'); card.style.setProperty('--my', (e.clientY - r.top) + 'px');
    });
    document.querySelector('.back-btn').addEventListener('click', e => {
        if (reduceMotion || e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault();
        const href = e.currentTarget.href;
        document.querySelector('.curtain').classList.add('cover');
        setTimeout(() => { location.href = href; }, 480);
    });
    window.addEventListener('pageshow', e => { if (e.persisted) document.querySelector('.curtain').classList.remove('cover'); });
    $('buildBtn').onclick = finishBuild;
    $('modalClose').onclick = () => $('modal').classList.remove('show');
    $('modalConfirm').onclick = () => {
        $('modal').classList.remove('show');
        const saved = saveBuild(defaultName(), 'Ordered', true);
        toast(`Fabrication initiated: ${state.model.name} · ${fmt(totalPrice())}${saved ? ' · saved to My Garage' : ''}`);
    };
    $('undoBtn').onclick = undo; $('redoBtn').onclick = redo; $('resetBtn').onclick = resetBuild;
    paintHistory();
    $('keysBtn').onclick = () => toggleKeys();
    initKeys();
}
boot();

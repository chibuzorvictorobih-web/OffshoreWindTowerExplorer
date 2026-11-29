# Offshore Wind Turbine Tower Vibration Explorer

Chibuzor Victor Obih · Mechanical engineering portfolio · REM PLUS2

## Run the app

Extract the ZIP and open **index.html** in a modern browser. The app runs offline
with no installation or third-party dependencies. To serve it locally, run
`python -m http.server 8000` from this folder and visit `http://localhost:8000`.

1. Start with the **5 MW reference-inspired tower**.
2. Read the Campbell diagram and frequency-separation table. The horizontal line
   is the first bending frequency and the sloped lines are the excitation orders.
3. Switch to **3P crossing demonstration** to see a crossing near 7.83 rpm.
4. Move the rotor-speed slider to compare the normalized harmonic response at
   each order. Edit mass or geometry to see how the crossing moves.
5. Download the 201-point operating-speed sweep as CSV. The crossing table uses
   exact analytical intersections, so a crossing can fall between CSV samples.

## Engineering model

The tower is an annular Euler–Bernoulli beam on a rigid base. Outside diameter
and wall thickness both vary linearly with height. The section properties use
the full annulus. SI units are used internally. The rotor–nacelle assembly is
represented by a point mass at the tip.

For normalized height s = z/L, the assumed transverse mode shape is
φ(s) = s²(3 − s)/2, the normalized static tip-load shape of a uniform
cantilever. Curvature is 3(1 − s)/L². The Rayleigh quotient uses:

- Modal stiffness K = ∫ E I(z) [d²φ/dz²]² dz.
- Modal mass M = ∫ ρ A(z) φ(z)² dz + M_tip.
- First frequency f₁ = √(K/M)/(2π).

Composite midpoint quadrature with 240 slices integrates the tower terms.
The mode shape is prescribed and independent of the selected geometry.
The model addresses one transverse bending direction of an axisymmetric tower.

At N rpm, excitation order k has frequency kN/60. The two screened orders are
1 and the blade count. The crossing occurs at N = 60f₁/k. For fractional
margin m, the near-frequency band is the part of the operating interval in
which |kN/(60f₁) − 1| ≤ m. Minimum separation is calculated continuously over
the operating range and normalized by f₁.

The harmonic amplification is 1/√[(1 − r²)² + (2ζr)²], where r is excitation
frequency divided by f₁ and ζ is the modal damping ratio. It is a displacement
ratio relative to the static response to the same generalized force. No forcing
amplitude is assumed, so the app reports neither absolute vibration nor fatigue life.

The educational screening model excludes foundation flexibility, platform
motion, hydrodynamic loading, aeroelastic coupling, rotor inertia and geometric
stiffness. The editable separation margin represents a scenario assumption.
Engineering design and operating decisions require a validated coupled model.

## Example data and expected results

The reference-inspired preset uses the NREL 5 MW baseline tower length
(87.6 m), base and top outside diameters (6.00 and 3.87 m), rotor and nacelle
masses (110 and 240 t), 210 GPa modulus, effective density of 8500 kg/m³,
three blades, and 6.9–12.1 rpm range. The 27–19 mm wall taper is an illustrative
simplification. The estimated mass of 267.6 t reflects this simplified geometry.
The 1% damping ratio and 10% separation margin are editable scenario settings.

| Preset | First frequency | 3P crossing | Inside operating range? |
| --- | ---: | ---: | --- |
| Reference-inspired tower | 0.3118 Hz | 6.24 rpm | No |
| 3P crossing demonstration | 0.3915 Hz | 7.83 rpm | Yes |
| Shorter tower comparison | 0.4955 Hz | 9.91 rpm | Yes |

The reference-inspired example demonstrates the model workflow. Verification
uses a uniform beam with an analytical Rayleigh quotient and the exact
Euler–Bernoulli first frequency as independent checks.

Jonkman, J., Butterfield, S., Musial, W., and Scott, G. (2009).
[Definition of a 5-MW Reference Wind Turbine for Offshore System Development](https://www.nrel.gov/docs/fy09osti/38060.pdf).
NREL/TP-500-38060, especially Table 1-1 and Section 6.

Project concept adapted from the structural dynamics workflow in
[VibraStruct](https://github.com/chibuzorvictorobih-web/VibraStruct).

## Reproduce the verification

With Node.js installed, run `node --test model.test.js`.

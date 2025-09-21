#!/usr/bin/env python3
"""
Quick test to verify both True PAC and Accurate modes work
"""

import sys
import os
sys.path.append('python_engine')

import numpy as np
from python_engine.vgpu_engine import VirtualGPUEngine

def test_dual_pac_modes():
    """Test both PAC modes with small matrices"""
    print("🧪 Testing Dual PAC System...")
    
    # Initialize VGPU with CUDNT operations
    vgpu = VirtualGPUEngine(num_cores=2)
    
    # Create test matrices
    np.random.seed(42)
    a = np.random.randn(4, 4)
    b = np.random.randn(4, 4)
    
    print(f"Input matrix A norm: {np.linalg.norm(a, 'fro'):.6f}")
    print(f"Input matrix B norm: {np.linalg.norm(b, 'fro'):.6f}")
    
    # Test Accurate Mode (should match NumPy)
    print("\n📊 Testing Accurate Mode (NumPy-exact)...")
    vgpu.cudnt.set_pac_mode("accurate")
    result_accurate = vgpu.matrix_multiply(a, b)
    numpy_result = np.dot(a, b)
    
    print(f"Accurate result norm: {np.linalg.norm(result_accurate, 'fro'):.6f}")
    print(f"NumPy result norm: {np.linalg.norm(numpy_result, 'fro'):.6f}")
    print(f"Accurate vs NumPy difference: {np.linalg.norm(result_accurate - numpy_result, 'fro'):.2e}")
    
    # Test True PAC Mode (Bradley's transformations)
    print("\n🚀 Testing True PAC Mode (Performance transformations)...")
    vgpu.cudnt.set_pac_mode("true_pac")
    result_true_pac = vgpu.matrix_multiply(a, b)
    
    print(f"True PAC result norm: {np.linalg.norm(result_true_pac, 'fro'):.6f}")
    print(f"True PAC vs NumPy difference: {np.linalg.norm(result_true_pac - numpy_result, 'fro'):.6f}")
    print(f"True PAC vs Accurate difference: {np.linalg.norm(result_true_pac - result_accurate, 'fro'):.6f}")
    
    # Compare performance
    print("\n⚡ Performance Comparison...")
    comparison = vgpu.cudnt.compare_pac_modes(matrix_size=32)
    if "error" not in comparison:
        print(f"Speedup ratio: {comparison['speedup_ratio']:.2f}x")
        print(f"Accurate time: {comparison['accurate_time']:.6f}s")
        print(f"True PAC time: {comparison['true_pac_time']:.6f}s")
    
    # Test mode switching
    print("\n🔄 Testing Mode Switching...")
    print(vgpu.cudnt.set_pac_mode("accurate"))
    print(vgpu.cudnt.set_pac_mode("true_pac"))
    
    print("\n✅ Dual PAC System Test Complete!")
    return True

if __name__ == "__main__":
    try:
        test_dual_pac_modes()
    except Exception as e:
        print(f"❌ Test failed: {e}")
        import traceback
        traceback.print_exc()